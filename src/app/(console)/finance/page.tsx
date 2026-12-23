import type { Metadata } from "next";
import Link from "next/link";
import { Download } from "lucide-react";
import { ApiProblemState } from "@/components/shared/api-problem-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  EscrowTable,
  PaymentsTable,
  PayoutsTable,
  RefundsTable,
} from "@/features/finance/components/finance-tables";
import { MoneyRequestDialog } from "@/features/finance/components/money-request-dialog";
import { adminApi } from "@/lib/api/client";
import { loadPage } from "@/lib/api/page-load";
import { hasPermission } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/require-permission";
import { formatPaise } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Finance" };

const TABS = [
  { key: "payments", label: "Payments" },
  { key: "escrow", label: "Escrow" },
  { key: "refunds", label: "Refunds" },
  { key: "payouts", label: "Payouts" },
  { key: "reconciliation", label: "Reconciliation" },
] as const;
type Tab = (typeof TABS)[number]["key"];
const PAGE_SIZE = 25;

function first(value?: string | string[]) {
  return (Array.isArray(value) ? value[0] : value) || undefined;
}

async function loadTab(tab: Tab, token: string, page: number) {
  const query = { page, size: PAGE_SIZE };
  switch (tab) {
    case "payments":
      return { tab, result: await loadPage(adminApi.payments(token, query)) } as const;
    case "escrow":
      return { tab, result: await loadPage(adminApi.escrow(token, query)) } as const;
    case "refunds":
      return { tab, result: await loadPage(adminApi.refunds(token, query)) } as const;
    case "payouts":
      return { tab, result: await loadPage(adminApi.payouts(token, query)) } as const;
    case "reconciliation":
      return { tab, result: await loadPage(adminApi.reconciliation(token)) } as const;
  }
}

export default async function FinancePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requirePermission("finance:view");
  const can = (permission: Parameters<typeof hasPermission>[1]) => hasPermission(session.permissions, permission);
  const params = await searchParams;
  const tab: Tab = TABS.find((item) => item.key === first(params.tab))?.key ?? "payments";
  const page = Math.max(0, Number(first(params.page)) || 0);
  const loaded = await loadTab(tab, session.token, page);
  const linkBookings = can("booking:view");
  const paging = (data: { page: number; size: number; total: number }) => ({
    page: data.page,
    pageSize: data.size,
    totalItems: data.total,
    query: { tab },
  });

  return (
    <>
      <PageHeader
        title="Finance"
        description="Payments, escrow holds, refunds and payouts, with reconciliation mismatches. Refunds and payouts need a second person to approve."
        actions={
          <>
            {can("refund:request") ? <MoneyRequestDialog kind="refund" /> : null}
            {can("payout:request") ? <MoneyRequestDialog kind="payout" /> : null}
          </>
        }
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Finance views" className="flex flex-wrap gap-1 rounded-lg border bg-card p-1">
          {TABS.map((item) => (
            <Link
              key={item.key}
              href={`/finance?tab=${item.key}`}
              aria-current={item.key === tab ? "page" : undefined}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground",
                item.key === tab && "bg-muted font-medium text-foreground",
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        {tab !== "reconciliation" ? (
          <Button size="sm" variant="outline" asChild>
            <a href={`/finance/export?type=${tab}`} download>
              <Download aria-hidden="true" />
              Export CSV
            </a>
          </Button>
        ) : null}
      </div>

      {loaded.result.problem ? (
        <ApiProblemState problem={loaded.result.problem} title="Could not load finance data" />
      ) : loaded.tab === "payments" && loaded.result.data ? (
        <PaymentsTable rows={loaded.result.data.items} paging={paging(loaded.result.data)} linkBookings={linkBookings} />
      ) : loaded.tab === "escrow" && loaded.result.data ? (
        <EscrowTable rows={loaded.result.data.items} paging={paging(loaded.result.data)} linkBookings={linkBookings} />
      ) : loaded.tab === "refunds" && loaded.result.data ? (
        <RefundsTable
          rows={loaded.result.data.items}
          paging={paging(loaded.result.data)}
          linkBookings={linkBookings}
          canRetry={can("refund:approve")}
        />
      ) : loaded.tab === "payouts" && loaded.result.data ? (
        <PayoutsTable rows={loaded.result.data.items} paging={paging(loaded.result.data)} canRetry={can("payout:approve")} />
      ) : loaded.tab === "reconciliation" && loaded.result.data ? (
        <section aria-labelledby="reconciliation" className="space-y-4">
          <div className="flex items-center gap-2">
            <h2 id="reconciliation" className="text-sm font-semibold">
              Reconciliation
            </h2>
            <Badge variant={loaded.result.data.reconciles ? "secondary" : "destructive"}>
              {loaded.result.data.reconciles ? "Reconciles" : `${loaded.result.data.mismatches.length} mismatches`}
            </Badge>
          </div>
          <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            {[
              ["Payments collected", loaded.result.data.paymentsCollectedPaise],
              ["Refunds processed", loaded.result.data.refundsProcessedPaise],
              ["Escrow held", loaded.result.data.escrowHeldPaise],
              ["Ledger escrow balance", loaded.result.data.ledgerEscrowBalancePaise],
              ["Payouts paid", loaded.result.data.payoutsPaidPaise],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border bg-card p-4">
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="tabular text-xl font-semibold">{formatPaise(value as number)}</dd>
              </div>
            ))}
          </dl>
          {loaded.result.data.mismatches.length > 0 ? (
            <ul className="divide-y rounded-lg border bg-card">
              {loaded.result.data.mismatches.map((item, index) => (
                <li key={`${item.type}-${item.entityId ?? index}`} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                  <Badge variant="destructive">{item.type}</Badge>
                  <span className="flex-1">{item.detail}</span>
                  <span className="font-mono text-xs text-muted-foreground">
                    {item.entityType} {item.entityId?.slice(-8) ?? ""}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Payments, refunds, escrow and payouts reconcile with the ledger.</p>
          )}
        </section>
      ) : null}
    </>
  );
}
