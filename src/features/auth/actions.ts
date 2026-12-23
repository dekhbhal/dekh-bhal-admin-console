"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminApi } from "@/lib/api/client";
import { isApiProblem } from "@/lib/api/problem";
import { MFA_COOKIE, SESSION_COOKIE } from "@/lib/auth/permissions";
import { getSessionToken } from "@/lib/auth/session";
import { inviteSchema, loginSchema, mfaSchema, zodErrors, type AuthState } from "./schemas";

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
} as const;

// The contract carries no session expiry; the UI caps its own cookie at 8h.
// shortcut: fixed 8h ceiling, revisit when the backend exposes idle/absolute expiry.
const SESSION_MAX_AGE = 8 * 60 * 60;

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

  let challenge;
  try {
    challenge = await adminApi.login(parsed.data.email, parsed.data.password);
  } catch (error) {
    if (isApiProblem(error, 401)) return { error: "Email or password is incorrect." };
    return problemState(error, "Sign-in could not be completed. Try again.");
  }

  const store = await cookies();
  store.set(MFA_COOKIE, challenge.challengeToken, {
    ...COOKIE_OPTIONS,
    maxAge: Math.max(1, challenge.expiresInSeconds),
  });
  const next = safeNext(parsed.data.next);
  const suffix = next === "/" ? "" : `?next=${encodeURIComponent(next)}`;
  redirect(`/mfa${suffix}`);
}

export async function verifyMfa(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = mfaSchema.safeParse({
    code: formData.get("code"),
    next: formData.get("next") ?? undefined,
  });
  if (!parsed.success) return { errors: zodErrors(parsed.error) };

  const challengeToken = (await cookies()).get(MFA_COOKIE)?.value;
  if (!challengeToken) redirect("/login");

  let session;
  try {
    session = await adminApi.verifyMfa(challengeToken, parsed.data.code.trim());
  } catch (error) {
    if (isApiProblem(error, 401)) return { error: "That code is not valid. Check the code and try again." };
    return problemState(error, "Verification could not be completed. Try again.");
  }

  const store = await cookies();
  store.set(SESSION_COOKIE, session.token, { ...COOKIE_OPTIONS, maxAge: SESSION_MAX_AGE });
  store.delete(MFA_COOKIE);
  redirect(safeNext(parsed.data.next));
}

export async function acceptInvite(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = inviteSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) return { errors: zodErrors(parsed.error) };

  try {
    const enrollment = await adminApi.acceptInvite(parsed.data.token, parsed.data.password);
    return {
      enrollment: {
        secret: enrollment.totpSecret,
        otpauthUri: enrollment.otpauthUri,
        recoveryCodes: enrollment.recoveryCodes,
      },
    };
  } catch (error) {
    if (isApiProblem(error, 401)) {
      return { error: "This invite is invalid, expired, used or revoked. Ask a Super Admin for a new one." };
    }
    return problemState(error, "The invite could not be accepted. Try again.");
  }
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
