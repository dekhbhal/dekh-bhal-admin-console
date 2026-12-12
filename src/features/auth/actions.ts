"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminApi } from "@/lib/api/client";
import { isApiProblem } from "@/lib/api/problem";
import type { components } from "@/lib/api/schema";
import { MFA_COOKIE, SESSION_COOKIE } from "@/lib/auth/permissions";
import { getSessionToken } from "@/lib/auth/session";
import { inviteSchema, loginSchema, mfaCodeSchema, mfaSchema, zodErrors, type AuthState } from "./schemas";

type Schemas = components["schemas"];

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
} as const;

function maxAge(expiresAt: string) {
  return Math.max(1, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000));
}

function safeNext(next?: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

function problemState(error: unknown, fallback: string): AuthState {
  if (!isApiProblem(error)) return { error: fallback };
  const errors: Record<string, string> = {};
  for (const item of error.fieldErrors ?? []) {
    if (!errors[item.field]) errors[item.field] = item.message;
  }
  return {
    error:
      error.status === 429
        ? "Too many attempts. Wait a few minutes and try again."
        : (error.detail ?? error.title),
    errors: Object.keys(errors).length > 0 ? errors : undefined,
  };
}

async function writeCookie(name: string, value: string, expiresAt: string) {
  const store = await cookies();
  store.set(name, value, { ...COOKIE_OPTIONS, maxAge: maxAge(expiresAt) });
}

async function clearCookies() {
  const store = await cookies();
  store.delete(MFA_COOKIE);
  store.delete(SESSION_COOKIE);
}

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next") ?? undefined,
  });
  if (!parsed.success) return { errors: zodErrors(parsed.error) };

  let challenge: Schemas["MfaChallenge"];
  try {
    challenge = await adminApi.login(parsed.data.email, parsed.data.password);
  } catch (error) {
    if (isApiProblem(error, 401)) return { error: "Email or password is incorrect." };
    return problemState(error, "Sign-in could not be completed. Try again.");
  }

  await writeCookie(MFA_COOKIE, challenge.mfaToken, challenge.mfaTokenExpiresAt);
  const next = safeNext(parsed.data.next);
  const suffix = next === "/" ? "" : `?next=${encodeURIComponent(next)}`;
  redirect(`${challenge.mfaEnrollmentRequired ? "/mfa/setup" : "/mfa"}${suffix}`);
}

export async function verifyMfa(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = mfaSchema.safeParse({
    code: formData.get("code"),
    next: formData.get("next") ?? undefined,
  });
  if (!parsed.success) return { errors: zodErrors(parsed.error) };

  const mfaToken = (await cookies()).get(MFA_COOKIE)?.value;
  if (!mfaToken) redirect("/login");

  const value = parsed.data.code.trim();
  const isTotp = /^\d{6}$/.test(value);

  let session: Schemas["Session"];
  try {
    session = await adminApi.verifyMfa(
      mfaToken,
      isTotp ? { code: value } : { recoveryCode: value },
    );
  } catch (error) {
    if (isApiProblem(error, 401)) return { error: "That code is not valid. Check the code and try again." };
    return problemState(error, "Verification could not be completed. Try again.");
  }

  const store = await cookies();
  store.set(SESSION_COOKIE, session.sessionToken, {
    ...COOKIE_OPTIONS,
    maxAge: maxAge(session.absoluteExpiresAt),
  });
  store.delete(MFA_COOKIE);
  redirect(safeNext(parsed.data.next));
}

export type ConfirmMfaState = AuthState & { recoveryCodes?: string[] };

export async function confirmMfa(_prev: ConfirmMfaState, formData: FormData): Promise<ConfirmMfaState> {
  const parsed = mfaCodeSchema.safeParse({ code: formData.get("code") });
  if (!parsed.success) return { errors: zodErrors(parsed.error) };

  const mfaToken = (await cookies()).get(MFA_COOKIE)?.value;
  if (!mfaToken) return { error: "Your sign-in attempt expired. Start signing in again." };

  let session: Schemas["SessionWithRecovery"];
  try {
    session = await adminApi.confirmMfa(mfaToken, parsed.data.code);
  } catch (error) {
    if (isApiProblem(error, 401)) return { error: "That code is not valid. Check the code and try again." };
    return problemState(error, "Enrolment could not be completed. Try again.");
  }

  const store = await cookies();
  store.set(SESSION_COOKIE, session.sessionToken, {
    ...COOKIE_OPTIONS,
    maxAge: maxAge(session.absoluteExpiresAt),
  });
  store.delete(MFA_COOKIE);
  return { recoveryCodes: session.recoveryCodes };
}

export type EnrollmentState =
  | { ok: true; enrollment: Schemas["MfaEnrollment"] }
  | { ok: false; error: string };

export async function startMfaEnrollment(): Promise<EnrollmentState> {
  const mfaToken = (await cookies()).get(MFA_COOKIE)?.value;
  if (!mfaToken) return { ok: false, error: "Your sign-in attempt expired. Start signing in again." };

  try {
    return { ok: true, enrollment: await adminApi.enrollMfa(mfaToken) };
  } catch (error) {
    if (isApiProblem(error, 401)) return { ok: false, error: "Your sign-in attempt expired. Start signing in again." };
    return { ok: false, error: error instanceof Error ? error.message : "Enrolment could not be started." };
  }
}

export async function acceptInvite(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = inviteSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) return { errors: zodErrors(parsed.error) };

  let challenge: Schemas["MfaChallenge"];
  try {
    challenge = await adminApi.acceptInvite(parsed.data.token, parsed.data.password);
  } catch (error) {
    if (isApiProblem(error, 410)) {
      return { error: "This invite has expired, been used or been revoked. Ask a Super Admin for a new one." };
    }
    return problemState(error, "The invite could not be accepted. Try again.");
  }

  await writeCookie(MFA_COOKIE, challenge.mfaToken, challenge.mfaTokenExpiresAt);
  redirect(challenge.mfaEnrollmentRequired ? "/mfa/setup" : "/mfa");
}

export async function logout() {
  const sessionToken = await getSessionToken();
  if (sessionToken) {
    try {
      await adminApi.logout(sessionToken);
    } catch {
      // Clear local cookies even if the backend session already expired.
    }
  }
  await clearCookies();
  redirect("/login");
}
