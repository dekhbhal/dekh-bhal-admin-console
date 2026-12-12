"use server";

import { revalidatePath } from "next/cache";
import { adminApi } from "@/lib/api/client";
import { mutationError } from "@/lib/api/action-error";
import type { components } from "@/lib/api/schema";
import { requirePermission } from "@/lib/auth/require-permission";

type StaffStatus = components["schemas"]["StaffStatusRequest"]["status"];

export type MutationResult = { error?: string; message?: string };

export async function updateStaffStatus(id: string, status: StaffStatus, reason: string): Promise<MutationResult> {
  const session = await requirePermission("staff:manage");
  try {
    await adminApi.setStaffStatus(session.token, id, status, reason);
    revalidatePath("/staff");
    return {};
  } catch (error) {
    return { error: mutationError(error, "The account could not be updated.") };
  }
}

export async function updateStaffRoles(
  id: string,
  roleId: string,
  expiresAt: string | null,
  reason: string,
): Promise<MutationResult> {
  const session = await requirePermission("staff:manage");
  try {
    const result = await adminApi.setStaffRoles(session.token, id, [{ roleId, expiresAt }], reason);
    revalidatePath("/staff");
    revalidatePath("/approvals");
    if ("type" in result) {
      return { message: "Super Admin grants need a second approver. The request is now in Approvals." };
    }
    return {};
  } catch (error) {
    return { error: mutationError(error, "The roles could not be updated.") };
  }
}

export async function createStaffInvite(
  email: string,
  name: string,
  roleId: string,
): Promise<MutationResult> {
  const session = await requirePermission("staff:manage");
  try {
    const result = await adminApi.createInvite(session.token, {
      email,
      name,
      roles: [{ roleId }],
    });
    revalidatePath("/staff");
    revalidatePath("/approvals");
    if ("type" in result) {
      return { message: "A Super Admin invite needs a second approver. The request is now in Approvals." };
    }
    return { message: "Invite created. The staff member can now accept it." };
  } catch (error) {
    return { error: mutationError(error, "The invite could not be created.") };
  }
}

export async function revokeStaffInvite(id: string): Promise<MutationResult> {
  const session = await requirePermission("staff:manage");
  try {
    await adminApi.revokeInvite(session.token, id);
    revalidatePath("/staff");
    return {};
  } catch (error) {
    return { error: mutationError(error, "The invite could not be revoked.") };
  }
}
