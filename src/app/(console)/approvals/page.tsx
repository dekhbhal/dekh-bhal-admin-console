import type { Metadata } from "next";
import Link from "next/link";
import { ApiProblemState } from "@/components/shared/api-problem-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { ApprovalsTable, type ApprovalContext } from "@/features/approvals/components/approvals-table";
import { APPROVAL_VIEW_PERMISSIONS } from "@/features/approvals/decide-permission";
import { adminApi } from "@/lib/api/client";
import { loadPage } from "@/lib/api/page-load";
import { hasPermission } from "@/lib/auth/permissions";
import { requireAnyPermission } from "@/lib/auth/require-permission";
import { formatPaise, shortId } from "@/lib/format";
import { selectClass } from "@/lib/utils";

export const metadata: Metadata = { title: "Approvals" };

const STATUSES = ["PENDING", "APPROVED", "REJECTED"] as const;

function first(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ApprovalsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requireAnyPermission(APPROVAL_VIEW_PERMISSIONS);
  const params = await searchParams;
  const pageNumber = Number.parseInt(first(params.page) ?? "0", 10);
  const page = Number.isFinite(pageNumber) && pageNumber > 0 ? pageNumber : 0;
  const status = STATUSES.find((value) => value === first(params.status));

  const result = await loadPage(adminApi.approvals(session.token, { page, size: 25, status }));

  // shortcut: ApprovalResponse has no subject, so money context is joined by approvalId from the
  // newest 200 refunds/payouts. Replace when the contract adds a subject to approvals.
  const context: Record<string, ApprovalContext> = {};
  const hasMoney = result.data?.items.some((item) => item.type === "REFUND" || item.type === "PAYOUT");
  if (hasMoney && hasPermission(session.permissions, "finance:view")) {
    const [refunds, payouts] = await Promise.allSettled([
      adminApi.refunds(session.token, { size: 200 }),
      adminApi.payouts(session.token, { size: 200 }),
    ]);
    const linkBookings = hasPermission(session.permissions, "booking:view");
    if (refunds.status === "fulfilled") {
      for (const refund of refunds.value.items) {
        if (!refund.approvalId) continue;
        context[refund.approvalId] = {
          text: `Booking ${shortId(refund.bookingId)} · ${formatPaise(refund.amountPaise)} · ${refund.status}`,
          href: linkBookings ? `/bookings/${refund.bookingId}` : undefined,
        };
      }
    }
    if (payouts.status === "fulfilled") {
      for (const payout of payouts.value.items) {
        if (!payout.approvalId) continue;
        context[payout.approvalId] = {
          text: `Specialist ${shortId(payout.specialistId)} · ${formatPaise(payout.amountPaise)} · ${payout.status}`,
        };
      }
    }
  }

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
            className={selectClass}
          >
            <option value="">Pending (default)</option>
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" variant="outline">
          Filter
        </Button>
        {status ? (
          <Button type="button" variant="ghost" asChild>
            <Link href="/approvals">Clear</Link>
          </Button>
        ) : null}
      </form>

      {result.problem ? (
        <ApiProblemState problem={result.problem} title="Could not load approvals" />
      ) : (
        <ApprovalsTable
          page={result.data}
          query={{ status }}
          viewer={{ id: session.id, permissions: session.permissions }}
          context={context}
        />
      )}
    </>
  );
}
