"use server";

import { revalidatePath } from "next/cache";
import { adminApi } from "@/lib/api/client";
import { mutationError } from "@/lib/api/action-error";
import { isApiProblem } from "@/lib/api/problem";
import { requirePermission } from "@/lib/auth/require-permission";
import { offerSchema } from "./schemas";

export type MutationResult = { error?: string };

export async function createOffer(input: unknown): Promise<MutationResult> {
  const session = await requirePermission("offer:manage");
  const parsed = offerSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form." };
  try {
    await adminApi.createOffer(session.token, parsed.data);
    revalidatePath("/offers");
    return {};
  } catch (error) {
    if (isApiProblem(error, 409)) return { error: error.detail ?? "Another offer already uses this code." };
    return { error: mutationError(error, "The offer could not be created.") };
  }
}

export async function setOfferStatus(id: string, status: "ACTIVE" | "PAUSED"): Promise<MutationResult> {
  const session = await requirePermission("offer:manage");
  try {
    await adminApi.updateOffer(session.token, id, { status });
    revalidatePath("/offers");
    revalidatePath("/audit");
    return {};
  } catch (error) {
    return { error: mutationError(error, "The offer status could not be changed.") };
  }
}
