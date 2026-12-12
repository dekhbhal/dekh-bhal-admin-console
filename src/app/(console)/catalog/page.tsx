import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/states";
import { requirePermission } from "@/lib/auth/require-permission";

export const metadata: Metadata = { title: "Catalog" };

export default async function CatalogPage() {
  const session = await requirePermission("catalog:view");
  const canManage = session.permissions.includes("catalog:manage");

  return (
    <>
      <PageHeader
        title="Catalog & pricing"
        description={
          canManage
            ? "Category tree, prices with effective dates and required documents. Categories are deactivated, never deleted."
            : "View the category tree, current prices and required documents."
        }
      />
      <EmptyState
        title="Catalog connects in phase 2"
        description="Categories, sub-categories, price history and verification rules arrive with the catalog API."
      />
    </>
  );
}
