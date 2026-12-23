"use server";

import { adminApi } from "@/lib/api/client";
import { requirePermission } from "@/lib/auth/require-permission";

/** Audited reveal of one masked user field; each call is logged by the backend. */
export async function revealUserField(id: string, field: "phone" | "email") {
  const session = await requirePermission("pii:reveal");
  const user = await adminApi.user(session.token, id, true);
  return user[field] ?? "—";
}

/** Audited reveal of all care recipient details for one user. */
export async function revealCareRecipients(id: string) {
  const session = await requirePermission("pii:reveal");
  const user = await adminApi.user(session.token, id, true);
  return user.careRecipients;
}
