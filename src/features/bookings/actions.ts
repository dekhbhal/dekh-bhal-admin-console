"use server";

import { revalidatePath } from "next/cache";
import { adminApi } from "@/lib/api/client";
import { mutationError } from "@/lib/api/action-error";
import { isApiProblem } from "@/lib/api/problem";
import { requirePermission } from "@/lib/auth/require-permission";

export type MutationResult = { error?: string };

function refresh(id: string) {
  revalidatePath("/bookings");
  revalidatePath(`/bookings/${id}`);
  revalidatePath("/audit");
}

export async function assignBooking(id: string, specialistId: string, reason: string): Promise<MutationResult> {
  const session = await requirePermission("booking:assign");
  try {
    await adminApi.assignBooking(session.token, id, { specialistId: specialistId.trim(), reason });
    refresh(id);
    return {};
  } catch (error) {
    // The backend explains why the specialist cannot take it (suspended, slot conflict, live offer).
    if (isApiProblem(error, 409) && error.code !== "INVALID_BOOKING_STATE") {
      return { error: `Assignment rejected: ${error.detail ?? error.title}` };
    }
    return { error: mutationError(error, "The booking could not be assigned.") };
  }
}

export async function redispatchBooking(id: string, reason: string): Promise<MutationResult> {
  const session = await requirePermission("booking:assign");
  try {
    await adminApi.redispatchBooking(session.token, id, reason);
    refresh(id);
    return {};
  } catch (error) {
    return { error: mutationError(error, "The booking could not be re-dispatched.") };
  }
}

export async function cancelBooking(id: string, reason: string): Promise<MutationResult> {
  const session = await requirePermission("booking:manage");
  try {
    await adminApi.cancelBooking(session.token, id, reason);
    refresh(id);
    return {};
  } catch (error) {
    return { error: mutationError(error, "The booking could not be cancelled.") };
  }
}

export async function closeVisit(
  id: string,
  stage: "START" | "END",
  evidence: string,
  reason: string,
): Promise<MutationResult> {
  const session = await requirePermission("booking:manage");
  try {
    await adminApi.closeVisit(session.token, id, { stage, evidence, reason });
    refresh(id);
    return {};
  } catch (error) {
    return { error: mutationError(error, "The OTP exception could not be recorded.") };
  }
}

/** Audited reveal of one masked booking field; each call is logged by the backend. */
export async function revealBookingField(id: string, field: "contactPhone" | "notes") {
  const session = await requirePermission("pii:reveal");
  const booking = await adminApi.booking(session.token, id, true);
  return booking[field] ?? "—";
}
