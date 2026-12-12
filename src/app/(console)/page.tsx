import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/states";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requirePermission } from "@/lib/auth/require-permission";
import type { Permission } from "@/lib/auth/permissions";

export const metadata: Metadata = { title: "Dashboard" };

type Kpi = { label: string; permission: Permission; hint: string };

const KPI_GROUPS: { title: string; items: Kpi[] }[] = [
  {
    title: "Verification",
    items: [
      { label: "Pending cases", permission: "metrics:verification", hint: "Oldest first in the queue" },
      { label: "Median time to decide", permission: "metrics:verification", hint: "Last 30 days" },
    ],
  },
  {
    title: "Bookings",
    items: [
      { label: "Open requests", permission: "metrics:bookings", hint: "Awaiting assignment or acceptance" },
      { label: "Time to assign (median)", permission: "metrics:bookings", hint: "Request to acceptance" },
    ],
  },
  {
    title: "Money",
    items: [
      { label: "Gross booking value", permission: "metrics:money", hint: "Completed visits" },
      { label: "Platform earnings", permission: "metrics:money", hint: "Net of refunds and discounts" },
    ],
  },
  {
    title: "Counts",
    items: [
      { label: "Specialists", permission: "metrics:counts", hint: "All states" },
      { label: "Users", permission: "metrics:counts", hint: "Total accounts" },
    ],
  },
];

export default async function DashboardPage() {
  const session = await requirePermission("dashboard:view");
  const groups = KPI_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => session.permissions.includes(item.permission)),
  })).filter((group) => group.items.length > 0);

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Counts and work that needs attention. Figures load from the metrics API once it is connected."
      />

      <div className="space-y-6">
        {groups.map((group) => (
          <section key={group.title} aria-labelledby={`kpi-${group.title}`}>
            <h2 id={`kpi-${group.title}`} className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {group.title}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {group.items.map((item) => (
                <Card key={item.label} className="gap-1 py-4">
                  <CardHeader className="px-4">
                    <CardDescription>{item.label}</CardDescription>
                    <CardTitle className="tabular text-2xl font-semibold" aria-label="Not loaded">
                      —
                    </CardTitle>
                    <p className="text-xs text-muted-foreground">{item.hint}</p>
                  </CardHeader>
                </Card>
              ))}
            </div>
          </section>
        ))}

        <div className="grid gap-4 lg:grid-cols-2">
          <section aria-labelledby="attention" className="space-y-2">
            <h2 id="attention" className="text-sm font-semibold">
              Needs attention
            </h2>
            <EmptyState
              title="Nothing to act on yet"
              description="Unassigned bookings close to start time, failed payouts and stuck visits will surface here."
            />
          </section>
          {session.permissions.includes("metrics:verification") ? (
            <section aria-labelledby="expiring" className="space-y-2">
              <h2 id="expiring" className="text-sm font-semibold">
                Documents expiring in 30 days
              </h2>
              <EmptyState
                title="No expiry data yet"
                description="Expiring documents are listed here once the verification API is connected."
              />
            </section>
          ) : null}
        </div>
      </div>
    </>
  );
}
