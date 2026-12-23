import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { adminApi } from "@/lib/api/client";
import { isApiProblem } from "@/lib/api/problem";
import type { components } from "@/lib/api/schema";
import { SESSION_COOKIE, type Permission } from "./permissions";

export type Session = Omit<components["schemas"]["MeResponse"], "permissions"> & {
  /** Contract types Permission as a plain string; narrowed to the known set here. */
  permissions: Permission[];
  /** Opaque token from the httpOnly cookie, kept server-side only. */
  token: string;
};

export async function getSessionToken() {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

/** Validates the cookie against GET /me once per server request. */
export const getSession = cache(async (): Promise<Session | null> => {
  const token = await getSessionToken();
  if (!token) return null;

  try {
    const me = await adminApi.me(token);
    return { ...me, permissions: me.permissions as Permission[], token };
  } catch (error) {
    if (isApiProblem(error, 401)) return null;
    throw error;
  }
});
