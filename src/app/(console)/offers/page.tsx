import type { Metadata } from "next";
import Link from "next/link";
import { ApiProblemState } from "@/components/shared/api-problem-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { OfferDialog } from "@/features/offers/components/offer-dialog";
import { OffersTable } from "@/features/offers/components/offers-table";
import { adminApi } from "@/lib/api/client";
import { loadPage } from "@/lib/api/page-load";
import { hasPermission } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/require-permission";
import { selectClass } from "@/lib/utils";

export const metadata: Metadata = { title: "Offers" };

function first(value?: string | string[]) {
  return (Array.isArray(value) ? value[0] : value) || undefined;
}

export default async function OffersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requirePermission("offer:view");
  const canManage = hasPermission(session.permissions, "offer:manage");
  const params = await searchParams;
  const status = (["ACTIVE", "PAUSED"] as const).find((value) => value === first(params.status));
  const page = Math.max(0, Number(first(params.page)) || 0);

  const [result, catalog] = await Promise.all([
    loadPage(adminApi.offers(session.token, { status, page, size: 25 })),
    hasPermission(session.permissions, "catalog:view") ? loadPage(adminApi.categories(session.token)) : null,
  ]);
  const categories = catalog?.data ?? [];
  const scopeNames: Record<string, string> = {};
  for (const category of categories) {
    scopeNames[`c:${category.id}`] = category.name;
    for (const sub of category.subCategories) scopeNames[`s:${sub.id}`] = `${category.name} › ${sub.name}`;
  }

  return (
    <>
      <PageHeader
        title="Offers & discounts"
        description={
          canManage
            ? "Create and pause offers. Limits are checked atomically and discounts are calculated by the backend."
            : "View offers, redemption limits and discount cost."
        }
        actions={canManage ? <OfferDialog categories={categories} /> : null}
      />
      {canManage && catalog?.problem ? (
        <p className="mb-4 text-xs text-muted-foreground">
          The catalog could not be loaded, so the commission warning and category picker are unavailable.
        </p>
      ) : null}
      <form className="mb-4 flex flex-wrap items-end gap-2" action="/offers">
        <div className="space-y-1">
          <label htmlFor="offer-status" className="text-xs font-medium text-muted-foreground">
            Status
          </label>
          <select id="offer-status" name="status" defaultValue={status ?? ""} className={selectClass}>
            <option value="">All</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="PAUSED">PAUSED</option>
          </select>
        </div>
        <Button type="submit" variant="outline">
          Filter
        </Button>
        {status ? (
          <Button type="button" variant="ghost" asChild>
            <Link href="/offers">Clear</Link>
          </Button>
        ) : null}
      </form>
      {result.problem ? (
        <ApiProblemState problem={result.problem} title="Could not load offers" />
      ) : (
        <OffersTable
          rows={result.data.items}
          scopeNames={scopeNames}
          canManage={canManage}
          pagination={{ page: result.data.page, pageSize: result.data.size, totalItems: result.data.total, query: { status } }}
        />
      )}
    </>
  );
}
