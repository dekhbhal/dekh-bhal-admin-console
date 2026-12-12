"use server";

import { revalidatePath } from "next/cache";
import { adminApi } from "@/lib/api/client";
import { mutationError } from "@/lib/api/action-error";
import { requireAnyPermission } from "@/lib/auth/require-permission";

export type DecisionResult = { error?: string };

export async function decideApproval(
  id: string,
  decision: "approve" | "reject",
  note?: string,
): Promise<DecisionResult> {
  const session = await requireAnyPermission(["refund:approve", "payout:approve", "staff:manage"]);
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
