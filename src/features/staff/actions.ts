"use server";

import { revalidatePath } from "next/cache";
import { adminApi } from "@/lib/api/client";
import { mutationError } from "@/lib/api/action-error";
import { requirePermission } from "@/lib/auth/require-permission";

export type MutationResult = { error?: string; message?: string; inviteToken?: string };

export async function disableStaff(id: string): Promise<MutationResult> {
  const session = await requirePermission("staff:manage");
  try {
    await adminApi.disableStaff(session.token, id);
    revalidatePath("/staff");
    revalidatePath("/audit");
    return {};
  } catch (error) {
    return { error: mutationError(error, "The account could not be disabled.") };
  }
}

export async function updateStaffRoles(id: string, roleIds: string[]): Promise<MutationResult> {
  const session = await requirePermission("staff:manage");
  try {
    await adminApi.setStaffRoles(session.token, id, roleIds);
    revalidatePath("/staff");
    revalidatePath("/audit");
    return {};
  } catch (error) {
    return { error: mutationError(error, "The roles could not be updated.") };
  }
}

export async function createStaffInvite(
  email: string,
  name: string,
  roleIds: string[],
): Promise<MutationResult> {
  const session = await requirePermission("staff:manage");
  try {
    const invite = await adminApi.createInvite(session.token, { email, name, roleIds });
    revalidatePath("/staff");
    return { message: "Invite created.", inviteToken: invite.token };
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
