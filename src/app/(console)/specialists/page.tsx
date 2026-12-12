import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/states";
import { requirePermission } from "@/lib/auth/require-permission";

export const metadata: Metadata = { title: "Specialists" };

export default async function SpecialistsPage() {
  const session = await requirePermission("specialist:view");
  const canSuspend = session.permissions.includes("specialist:suspend");
  const canRequest = session.permissions.includes("specialist:suspend_request");

  return (
    <>
      <PageHeader
        title="Specialists"
        description={
          canSuspend
            ? "Search by name, phone or category. Suspension is a separate override with a mandatory reason."
            : canRequest
              ? "Search specialists and request a suspension for an Ops Manager to decide."
              : "Search specialists by status, category and document expiry."
        }
      />
      <EmptyState
        title="Specialist list connects in phase 2"
        description="Search, status, document expiry and suspend or reinstate arrive with the specialists API."
      />
    </>
  );
}
