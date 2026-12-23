import type { Metadata } from "next";
import Link from "next/link";
import { ApiProblemState } from "@/components/shared/api-problem-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { IncidentsTable } from "@/features/incidents/components/incidents-table";
import { adminApi } from "@/lib/api/client";
import { loadPage } from "@/lib/api/page-load";
import { requirePermission } from "@/lib/auth/require-permission";
import { selectClass } from "@/lib/utils";

export const metadata: Metadata = { title: "Incidents" };

const STATUSES = ["OPEN", "INVESTIGATING", "RESOLVED", "CLOSED"] as const;
const SEVERITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const;

function first(value?: string | string[]) {
  return (Array.isArray(value) ? value[0] : value) || undefined;
}

export default async function IncidentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requirePermission("incident:view");
  const params = await searchParams;
  const status = STATUSES.find((value) => value === first(params.status));
  const severity = SEVERITIES.find((value) => value === first(params.severity));
  const page = Math.max(0, Number(first(params.page)) || 0);
  const result = await loadPage(adminApi.incidents(session.token, { status, severity, page, size: 25 }));

  return (
    <>
      <PageHeader title="Safety incidents" description="Incidents linked to bookings, users and specialists, newest first." />
      <form className="mb-4 flex flex-wrap items-end gap-2" action="/incidents">
        <div className="space-y-1">
          <label htmlFor="incident-status" className="text-xs font-medium text-muted-foreground">
            Status
          </label>
          <select id="incident-status" name="status" defaultValue={status ?? ""} className={selectClass}>
            <option value="">All</option>
            {STATUSES.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor="incident-severity" className="text-xs font-medium text-muted-foreground">
            Severity
          </label>
          <select id="incident-severity" name="severity" defaultValue={severity ?? ""} className={selectClass}>
            <option value="">All</option>
            {SEVERITIES.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </div>
        <Button type="submit" variant="outline">
          Filter
        </Button>
        {status || severity ? (
          <Button type="button" variant="ghost" asChild>
            <Link href="/incidents">Clear</Link>
          </Button>
        ) : null}
      </form>
      {result.problem ? (
        <ApiProblemState problem={result.problem} title="Could not load incidents" />
      ) : (
        <IncidentsTable
          rows={result.data.items}
          pagination={{ page: result.data.page, pageSize: result.data.size, totalItems: result.data.total, query: { status, severity } }}
        />
      )}
    </>
  );
}
