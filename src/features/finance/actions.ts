"use server";

import { revalidatePath } from "next/cache";
import { adminApi } from "@/lib/api/client";
import { mutationError } from "@/lib/api/action-error";
import { requirePermission } from "@/lib/auth/require-permission";
import { rupeesToPaise } from "@/lib/format";

export type MutationResult = { error?: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function refresh() {
  revalidatePath("/finance");
  revalidatePath("/approvals");
  revalidatePath("/audit");
}

/** Validates the shared request fields at the trust boundary before calling the API. */
function parseRequest(targetId: string, amount: string, reason: string, idempotencyKey: string) {
  if (!UUID.test(targetId.trim())) return { error: "Enter a valid ID." } as const;
  const amountPaise = rupeesToPaise(amount);
  if (amountPaise == null) return { error: "Enter an amount above zero with at most 2 decimals." } as const;
  if (!reason.trim() || reason.length > 500) return { error: "Add a reason of up to 500 characters." } as const;
  if (!idempotencyKey || idempotencyKey.length > 64) return { error: "Reload the page and try again." } as const;
  return { targetId: targetId.trim(), amountPaise, reason: reason.trim(), idempotencyKey } as const;
}

/** The idempotency key is fixed per dialog, so a repeated submit cannot create a second refund. */
export async function requestRefund(bookingId: string, amount: string, reason: string, idempotencyKey: string): Promise<MutationResult> {
  const session = await requirePermission("refund:request");
  const parsed = parseRequest(bookingId, amount, reason, idempotencyKey);
  if ("error" in parsed) return { error: parsed.error };
  try {
    await adminApi.createRefund(session.token, {
      bookingId: parsed.targetId,
      amountPaise: parsed.amountPaise,
      reason: parsed.reason,
      idempotencyKey: parsed.idempotencyKey,
    });
    refresh();
    return {};
  } catch (error) {
    return { error: mutationError(error, "The refund request could not be created.") };
  }
}

export async function requestPayout(specialistId: string, amount: string, reason: string, idempotencyKey: string): Promise<MutationResult> {
  const session = await requirePermission("payout:request");
  const parsed = parseRequest(specialistId, amount, reason, idempotencyKey);
  if ("error" in parsed) return { error: parsed.error };
  try {
    await adminApi.createPayout(session.token, {
      specialistId: parsed.targetId,
      amountPaise: parsed.amountPaise,
      reason: parsed.reason,
      idempotencyKey: parsed.idempotencyKey,
    });
    refresh();
    return {};
  } catch (error) {
    return { error: mutationError(error, "The payout request could not be created.") };
  }
}

export async function retryRefund(id: string): Promise<MutationResult> {
  const session = await requirePermission("refund:approve");
  try {
    await adminApi.retryRefund(session.token, id);
    refresh();
    return {};
  } catch (error) {
    return { error: mutationError(error, "The refund could not be retried.") };
  }
}

export async function retryPayout(id: string): Promise<MutationResult> {
  const session = await requirePermission("payout:approve");
  try {
    await adminApi.retryPayout(session.token, id);
    refresh();
    return {};
  } catch (error) {
    return { error: mutationError(error, "The payout could not be retried.") };
  }
}
