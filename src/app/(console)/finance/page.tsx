import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/states";
import { requirePermission } from "@/lib/auth/require-permission";

export const metadata: Metadata = { title: "Finance" };

export default async function FinancePage() {
  await requirePermission("finance:view");

  return (
    <>
      <PageHeader
        title="Finance"
        description="Payments, escrow holds, payouts and refunds, with reconciliation mismatches. Money actions need a second person."
      />
      <EmptyState
        title="Finance connects in phase 4"
        description="Payments, escrow, payouts and reconciliation arrive with the finance API."
      />
    </>
  );
}
