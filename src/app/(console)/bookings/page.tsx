import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/states";
import { requirePermission } from "@/lib/auth/require-permission";

export const metadata: Metadata = { title: "Bookings" };

export default async function BookingsPage() {
  await requirePermission("booking:view");

  return (
    <>
      <PageHeader
        title="Bookings"
        description="Live requests, offer timeline, manual assignment and cancellation. Stuck and safety-related bookings come first."
      />
      <EmptyState
        title="Bookings connect in phase 3"
        description="Live polling, assignment, re-dispatch and OTP exceptions arrive with the bookings API."
      />
    </>
  );
}
