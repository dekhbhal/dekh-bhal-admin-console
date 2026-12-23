import type { Metadata } from "next";
import Link from "next/link";
import { ApiProblemState } from "@/components/shared/api-problem-state";
import { AutoRefresh } from "@/components/shared/auto-refresh";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BookingsTable } from "@/features/bookings/components/bookings-table";
import { adminApi } from "@/lib/api/client";
import { loadPage } from "@/lib/api/page-load";
import type { BookingQuery } from "@/lib/api/queries";
import { requirePermission } from "@/lib/auth/require-permission";
import { selectClass } from "@/lib/utils";

export const metadata: Metadata = { title: "Bookings" };

const STATUSES = ["SEARCHING", "ASSIGNED", "IN_PROGRESS", "COMPLETED", "CANCELLED", "EXPIRED"] as const;
const PAGE_SIZE = 25;

function first(value?: string | string[]) {
  return (Array.isArray(value) ? value[0] : value) || undefined;
}

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requirePermission("booking:view");
  const params = await searchParams;
  const status = STATUSES.find((value) => value === first(params.status));
  const from = first(params.from);
  const to = first(params.to);
  const page = Math.max(0, Number(first(params.page)) || 0);

  const query: BookingQuery = {
    page,
    size: PAGE_SIZE,
    status,
    from: from ? `${from}T00:00:00Z` : undefined,
    to: to ? `${to}T23:59:59Z` : undefined,
  };
  const result = await loadPage(adminApi.bookings(session.token, query));

  return (
    <>
      <PageHeader
        title="Bookings"
        description="Live requests, newest slot first. Open a booking for its offer timeline, assignment, re-dispatch, cancellation and OTP exceptions."
        actions={<AutoRefresh seconds={12} />}
      />

      <form className="mb-4 flex flex-wrap items-end gap-2" action="/bookings">
        <div className="space-y-1">
          <label htmlFor="booking-status" className="text-xs font-medium text-muted-foreground">
            Status
          </label>
          <select id="booking-status" name="status" defaultValue={status ?? ""} className={selectClass}>
            <option value="">All</option>
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor="booking-from" className="text-xs font-medium text-muted-foreground">
            Slot from
          </label>
          <Input id="booking-from" type="date" name="from" defaultValue={from} className="h-9" />
        </div>
        <div className="space-y-1">
          <label htmlFor="booking-to" className="text-xs font-medium text-muted-foreground">
            Slot to
          </label>
          <Input id="booking-to" type="date" name="to" defaultValue={to} className="h-9" />
        </div>
        <Button type="submit" variant="outline">
          Filter
        </Button>
        {status || from || to ? (
          <Button type="button" variant="ghost" asChild>
            <Link href="/bookings">Clear</Link>
          </Button>
        ) : null}
      </form>

      {result.problem ? (
        <ApiProblemState problem={result.problem} title="Could not load bookings" />
      ) : (
        <BookingsTable
          rows={result.data.items}
          pagination={{
            page: result.data.page,
            pageSize: result.data.size,
            totalItems: result.data.total,
            query: { status, from, to },
          }}
        />
      )}
    </>
  );
}
