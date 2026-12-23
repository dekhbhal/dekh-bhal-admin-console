import type { Metadata } from "next";
import Link from "next/link";
import { ApiProblemState } from "@/components/shared/api-problem-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { BookingCharts } from "@/features/dashboard/components/booking-charts";
import { adminApi } from "@/lib/api/client";
import { loadPage } from "@/lib/api/page-load";
import { hasPermission } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/require-permission";
import { formatDateTime, formatDurationSeconds, formatPaise } from "@/lib/format";
import { dateRange, delta } from "@/features/dashboard/range";

export const metadata: Metadata = { title: "Dashboard" };

type KpiCard = { label: string; value: string; hint: string; href?: string };

const ATTENTION_LABEL: Record<string, string> = {
  UNASSIGNED_NEAR_START: "Unassigned near start",
  START_OTP_OVERDUE: "Start OTP overdue",
  LOW_RATING_REVIEW: "Low rating",
  FAILED_PAYOUT: "Failed payout",
};

const pct = (value?: number | null) => (value == null ? "—" : `${(value * 100).toFixed(1)}%`);
const num = (value?: number | null, digits = 0) => (value == null ? "—" : value.toFixed(digits));

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requirePermission("dashboard:view");
  const can = (permission: Parameters<typeof hasPermission>[1]) =>
    hasPermission(session.permissions, permission);
  const range = dateRange(await searchParams);
  const wantsSeries = can("metrics:bookings") || can("metrics:money");

  const [result, attention, series] = await Promise.all([
    loadPage(adminApi.metricsSummary(session.token)),
    loadPage(adminApi.needsAttention(session.token)),
    wantsSeries ? loadPage(adminApi.metricsTimeseries(session.token, range.fromIso, range.toIso)) : null,
  ]);

  const groups: { title: string; cards: KpiCard[] }[] = [];
  const metrics = result.data;

  if (series?.data && can("metrics:bookings")) {
    const { current, previous } = series.data;
    groups.push({
      title: "Bookings",
      cards: [
        {
          label: "Bookings created",
          value: num(current.bookingsCreated),
          hint: delta(current.bookingsCreated, previous.bookingsCreated, num(previous.bookingsCreated)),
          href: can("booking:view") ? "/bookings" : undefined,
        },
        { label: "Fill rate", value: pct(current.fillRate), hint: delta(current.fillRate, previous.fillRate, pct(previous.fillRate)) },
        {
          label: "Time to assign · median",
          value: formatDurationSeconds(current.medianTimeToAssignSeconds),
          hint: `Previous ${formatDurationSeconds(previous.medianTimeToAssignSeconds)}`,
        },
        {
          label: "Time to assign · 90th percentile",
          value: formatDurationSeconds(current.p90TimeToAssignSeconds),
          hint: `Previous ${formatDurationSeconds(previous.p90TimeToAssignSeconds)}`,
        },
        {
          label: "Offers per booking",
          value: num(current.offersPerBooking, 2),
          hint: delta(current.offersPerBooking, previous.offersPerBooking, num(previous.offersPerBooking, 2)),
        },
      ],
    });
  }

  if (series?.data && can("metrics:money")) {
    const { current, previous } = series.data;
    const financeHref = can("finance:view") ? "/finance" : undefined;
    const moneyCard = (label: string, key: keyof typeof current, hint: string, href = financeHref): KpiCard => {
      const now = current[key] as number | null | undefined;
      const before = previous[key] as number | null | undefined;
      return { label, value: formatPaise(now), hint: `${hint} · ${delta(now, before, formatPaise(before))}`, href };
    };
    groups.push({
      title: "Money",
      cards: [
        moneyCard("Gross booking value", "grossBookingValuePaise", "Paid for completed visits"),
        moneyCard("Platform earnings", "platformEarningsPaise", "Commission net of refunds and discounts"),
        moneyCard("Escrow held", "escrowHeldPaise", "Awaiting release", financeHref && "/finance?tab=escrow"),
        moneyCard("Payouts paid", "payoutsPaidPaise", "To specialists", financeHref && "/finance?tab=payouts"),
        moneyCard("Payouts pending", "payoutsPendingPaise", "Awaiting approval or transfer", financeHref && "/finance?tab=payouts"),
        moneyCard("Payouts failed", "payoutsFailedPaise", "Retry from Finance", financeHref && "/finance?tab=payouts"),
      ],
    });
    groups.push({
      title: "Offers",
      cards: [
        {
          label: "Offer redemptions",
          value: num(current.offerRedemptions),
          hint: delta(current.offerRedemptions, previous.offerRedemptions, num(previous.offerRedemptions)),
          href: can("offer:view") ? "/offers" : undefined,
        },
        moneyCard("Discount cost", "discountCostPaise", "Funded by the platform", can("offer:view") ? "/offers" : undefined),
      ],
    });
  }

  if (metrics && can("metrics:counts")) {
    const cards: KpiCard[] = [];
    for (const [state, count] of Object.entries(metrics.specialistsByState ?? {})) {
      cards.push({
        label: `Specialists · ${state}`,
        value: String(count),
        hint: state === "SUSPENDED" ? "Override active" : "In verification or eligible",
        href: can("specialist:view") ? "/specialists" : undefined,
      });
    }
    for (const [status, count] of Object.entries(metrics.usersByStatus ?? {})) {
      cards.push({
        label: `Users · ${status}`,
        value: String(count),
        hint: "Client accounts",
        href: can("user:view") ? "/users" : undefined,
      });
    }
    for (const [role, count] of Object.entries(metrics.staffByRole ?? {})) {
      cards.push({
        label: `Staff · ${role}`,
        value: String(count),
        hint: "Staff accounts by role",
        href: can("staff:manage") ? "/staff" : undefined,
      });
    }
    if (cards.length > 0) groups.push({ title: "Counts", cards });
  }

  if (metrics && can("metrics:verification")) {
    const verificationHref = can("verification:view") ? "/verification" : undefined;
    groups.push({
      title: "Verification",
      cards: [
        {
          label: "Pending documents",
          value: metrics.verificationBacklog == null ? "—" : String(metrics.verificationBacklog),
          hint: "Waiting for a decision",
          href: verificationHref,
        },
        {
          label: "Oldest pending case",
          value: formatDurationSeconds(metrics.oldestPendingAgeSeconds),
          hint: "Age of the oldest undecided document",
          href: verificationHref,
        },
        {
          label: "Documents expiring in 30 days",
          value:
            metrics.documentsExpiringIn30Days == null ? "—" : String(metrics.documentsExpiringIn30Days),
          hint: "Approved documents near expiry",
          href: verificationHref,
        },
      ],
    });
  }

  const current = series?.data?.current;
  const byState = Object.entries(current?.bookingsByState ?? {}).map(([state, count]) => ({ state, count }));
  const daily = (series?.data?.series ?? [])
    .filter((bucket) => bucket.bookingsCreated != null)
    .map((bucket) => ({ day: bucket.bucketStart.slice(5, 10), created: bucket.bookingsCreated! }));

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="What needs attention first, then trends for the selected range compared with the previous period. Each figure is filtered by your permissions."
      />
      <div className="space-y-6">
        <section aria-labelledby="needs-attention" className="rounded-xl border bg-card p-4">
          <h2 id="needs-attention" className="mb-3 text-sm font-semibold">
            Needs attention
          </h2>
          {attention.problem ? (
            <ApiProblemState problem={attention.problem} title="Could not load the attention list" />
          ) : attention.data.items.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing needs attention right now.</p>
          ) : (
            <ul className="divide-y">
              {attention.data.items.map((item, index) => (
                <li key={`${item.type}-${item.bookingId ?? item.payoutId ?? index}`} className="flex flex-wrap items-center gap-3 py-2 text-sm">
                  <Badge variant={item.type === "LOW_RATING_REVIEW" ? "outline" : "destructive"}>
                    {ATTENTION_LABEL[item.type] ?? item.type}
                  </Badge>
                  <span className="flex-1">{item.summary}</span>
                  <span className="text-xs text-muted-foreground">{formatDateTime(item.dueAt ?? item.slotStartAt ?? item.createdAt)}</span>
                  {item.bookingId && can("booking:view") ? (
                    <Button size="xs" variant="outline" asChild>
                      <Link href={`/bookings/${item.bookingId}`}>Open booking</Link>
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>

        {wantsSeries ? (
          <form className="flex flex-wrap items-end gap-2" action="/">
            <div className="space-y-1">
              <label htmlFor="range-from" className="text-xs font-medium text-muted-foreground">
                From
              </label>
              <Input id="range-from" type="date" name="from" defaultValue={range.from} className="h-9" />
            </div>
            <div className="space-y-1">
              <label htmlFor="range-to" className="text-xs font-medium text-muted-foreground">
                To
              </label>
              <Input id="range-to" type="date" name="to" defaultValue={range.to} className="h-9" />
            </div>
            <Button type="submit" variant="outline">
              Apply
            </Button>
            <p className="pb-2 text-xs text-muted-foreground">
              Compared with {series?.data ? `${series.data.previousFrom.slice(0, 10)} – ${range.previousTo}` : "the previous period"}
            </p>
          </form>
        ) : null}
        {series?.problem ? <ApiProblemState problem={series.problem} title="Could not load trends" /> : null}
        {result.problem ? <ApiProblemState problem={result.problem} title="Could not load dashboard counts" /> : null}

        {groups.map((group) => (
          <section key={group.title} aria-labelledby={`kpi-${group.title}`} className="space-y-3">
            <h2
              id={`kpi-${group.title}`}
              className="text-xs font-medium uppercase tracking-wide text-muted-foreground"
            >
              {group.title}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {group.cards.map((card) => {
                const body = (
                  <Card className="h-full gap-1 py-4 transition-colors hover:bg-muted/50">
                    <CardHeader className="px-4">
                      <CardDescription>{card.label}</CardDescription>
                      <CardTitle className="tabular text-2xl font-semibold">{card.value}</CardTitle>
                      <p className="text-xs text-muted-foreground">{card.hint}</p>
                    </CardHeader>
                  </Card>
                );
                return card.href ? (
                  <Link key={card.label} href={card.href} className="rounded-xl focus-visible:outline-2">
                    {body}
                  </Link>
                ) : (
                  <div key={card.label}>{body}</div>
                );
              })}
            </div>
            {group.title === "Bookings" && (byState.length > 0 || daily.length > 0) ? (
              <BookingCharts byState={byState} daily={daily} />
            ) : null}
          </section>
        ))}
        {groups.length === 0 && !result.problem ? (
          <p className="text-sm text-muted-foreground">
            No metric groups are available for your permissions yet.
          </p>
        ) : null}
      </div>
    </>
  );
}
