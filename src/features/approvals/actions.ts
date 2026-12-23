"use server";

import { revalidatePath } from "next/cache";
import { adminApi } from "@/lib/api/client";
import { mutationError } from "@/lib/api/action-error";
import { requireAnyPermission } from "@/lib/auth/require-permission";
import { APPROVAL_DECIDE_PERMISSIONS } from "./decide-permission";

export type DecisionResult = { error?: string };

export async function decideApproval(
  id: string,
  decision: "APPROVE" | "REJECT",
  note?: string,
): Promise<DecisionResult> {
  const session = await requireAnyPermission(APPROVAL_DECIDE_PERMISSIONS);
  try {
    await adminApi.decideApproval(session.token, id, decision, note);
    revalidatePath("/approvals");
    revalidatePath("/staff");
    revalidatePath("/audit");
    return {};
  } catch (error) {
    return { error: mutationError(error, "The decision could not be recorded.") };
  }
}
