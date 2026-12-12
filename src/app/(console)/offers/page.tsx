import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/states";
import { requirePermission } from "@/lib/auth/require-permission";

export const metadata: Metadata = { title: "Offers" };

export default async function OffersPage() {
  const session = await requirePermission("offer:view");
  const canManage = session.permissions.includes("offer:manage");

  return (
    <>
      <PageHeader
        title="Offers & discounts"
        description={
          canManage
            ? "Create and pause offers. Limits are checked atomically and discounts are calculated by the backend."
            : "View offers, redemption limits and discount cost."
        }
      />
      <EmptyState
        title="Offers connect in phase 4"
        description="Offer creation, pausing and redemption tracking arrive with the offers API."
      />
    </>
  );
}
