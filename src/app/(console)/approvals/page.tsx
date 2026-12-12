import type { Metadata } from "next";
import Link from "next/link";
import { ApiProblemState } from "@/components/shared/api-problem-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { ApprovalsTable } from "@/features/approvals/components/approvals-table";
import { adminApi } from "@/lib/api/client";
import { loadPage } from "@/lib/api/page-load";
import { requireAnyPermission } from "@/lib/auth/require-permission";

export const metadata: Metadata = { title: "Approvals" };

const STATUSES = ["PENDING", "APPROVED", "REJECTED", "CANCELLED"] as const;
const TYPES = ["SUPER_ADMIN_GRANT", "REFUND", "PAYOUT"] as const;
const TYPE_LABEL: Record<(typeof TYPES)[number], string> = {
  SUPER_ADMIN_GRANT: "Super Admin grant",
  REFUND: "Refund",
  PAYOUT: "Payout",
};

function first(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ApprovalsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requireAnyPermission(["refund:approve", "payout:approve", "staff:manage"]);
  const params = await searchParams;
  const pageNumber = Number.parseInt(first(params.page) ?? "0", 10);
  const page = Number.isFinite(pageNumber) && pageNumber > 0 ? pageNumber : 0;
  const status = STATUSES.find((value) => value === first(params.status));
  const type = TYPES.find((value) => value === first(params.type));

  const result = await loadPage(adminApi.approvals(session.token, { page, size: 25, status, type }));

  return (
    <>
      <PageHeader
        title="Approvals"
        description="Money and access changes that need a second person. Self-approval is rejected by the backend."
      />

      <form className="mb-4 flex flex-wrap items-end gap-2" action="/approvals">
        <div className="space-y-1">
          <label htmlFor="approval-status" className="text-xs font-medium text-muted-foreground">
            Status
          </label>
          <select
            id="approval-status"
            name="status"
            defaultValue={status ?? ""}
            className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <option value="">All statuses</option>
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor="approval-type" className="text-xs font-medium text-muted-foreground">
            Type
          </label>
          <select
            id="approval-type"
            name="type"
            defaultValue={type ?? ""}
            className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <option value="">All types</option>
            {TYPES.map((value) => (
              <option key={value} value={value}>
                {TYPE_LABEL[value]}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" variant="outline">
          Filter
        </Button>
        {status || type ? (
          <Button type="button" variant="ghost" asChild>
            <Link href="/approvals">Clear</Link>
          </Button>
        ) : null}
      </form>

      {result.problem ? (
        <ApiProblemState problem={result.problem} title="Could not load approvals" />
      ) : (
        <ApprovalsTable page={result.data} query={{ status, type }} />
      )}
    </>
  );
}
