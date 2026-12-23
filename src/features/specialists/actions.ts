"use server";

import { revalidatePath } from "next/cache";
import { adminApi } from "@/lib/api/client";
import { mutationError } from "@/lib/api/action-error";
import { requireAnyPermission, requirePermission } from "@/lib/auth/require-permission";

export type MutationResult = { error?: string; message?: string };

export async function suspendSpecialist(specialistId: string, reason: string): Promise<MutationResult> {
  const session = await requirePermission("specialist:suspend");
  try {
    await adminApi.suspendSpecialist(session.token, specialistId, reason);
    revalidatePath("/specialists");
    revalidatePath(`/verification/${specialistId}`);
    revalidatePath("/audit");
    return {};
  } catch (error) {
    return { error: mutationError(error, "The suspension could not be recorded.") };
  }
}

export async function reinstateSpecialist(specialistId: string, reason: string): Promise<MutationResult> {
  const session = await requirePermission("specialist:suspend");
  try {
    await adminApi.reinstateSpecialist(session.token, specialistId, reason);
    revalidatePath("/specialists");
    revalidatePath(`/verification/${specialistId}`);
    revalidatePath("/audit");
    return {};
  } catch (error) {
    return { error: mutationError(error, "The reinstatement could not be recorded.") };
  }
}

/** Support cannot suspend directly; it creates a second-person approval request. */
export async function requestSuspension(
  specialistId: string,
  specialistName: string,
  reason: string,
): Promise<MutationResult> {
  const session = await requireAnyPermission(["specialist:suspend_request", "specialist:suspend"]);
  try {
    await adminApi.createApproval(session.token, {
      type: "SPECIALIST_SUSPENSION",
      summary: `Suspend ${specialistName}`,
      subject: { specialistId },
      reason,
    });
    revalidatePath("/approvals");
    revalidatePath("/audit");
    return { message: "Suspension requested. A second approver must approve it in Approvals." };
  } catch (error) {
    return { error: mutationError(error, "The suspension request could not be created.") };
  }
}
