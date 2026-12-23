import type { Metadata } from "next";
import Link from "next/link";
import { ApiProblemState } from "@/components/shared/api-problem-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AuditTable } from "@/features/audit/components/audit-table";
import { adminApi } from "@/lib/api/client";
import { loadPage } from "@/lib/api/page-load";
import { hasPermission } from "@/lib/auth/permissions";
import { requireAnyPermission } from "@/lib/auth/require-permission";

export const metadata: Metadata = { title: "Audit log" };

function first(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

function dateTime(value: string | undefined, endOfDay = false) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  return new Date(`${value}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}Z`).toISOString();
}

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requireAnyPermission(["audit:view", "audit:view_own"]);
  const seesAll = hasPermission(session.permissions, "audit:view");
  const params = await searchParams;
  const pageNumber = Number.parseInt(first(params.page) ?? "0", 10);
  const page = Number.isFinite(pageNumber) && pageNumber > 0 ? pageNumber : 0;
  const action = first(params.action)?.trim() || undefined;
  const entityType = first(params.entityType)?.trim() || undefined;
  const fromRaw = first(params.from);
  const toRaw = first(params.to);

  const result = await loadPage(
    adminApi.audit(session.token, {
      page,
      size: 25,
      action,
      entityType,
      from: dateTime(fromRaw),
      to: dateTime(toRaw, true),
    }),
  );

  return (
    <>
      <PageHeader
        title="Audit log"
        description={
          seesAll
            ? "Every sensitive action, with who, what, before, after and why. Filter by entity, action and date."
            : "Your own actions only. A Super Admin or Ops Manager sees the full log."
        }
      />

      <form className="mb-4 flex flex-wrap items-end gap-2" action="/audit">
        <div className="space-y-1">
          <label htmlFor="audit-action" className="text-xs font-medium text-muted-foreground">
            Action
          </label>
          <Input id="audit-action" name="action" defaultValue={action} placeholder="staff.role.set" className="h-9 w-48" />
        </div>
        <div className="space-y-1">
          <label htmlFor="audit-entity" className="text-xs font-medium text-muted-foreground">
            Entity type
          </label>
          <Input id="audit-entity" name="entityType" defaultValue={entityType} placeholder="staff" className="h-9 w-36" />
        </div>
        <div className="space-y-1">
          <label htmlFor="audit-from" className="text-xs font-medium text-muted-foreground">
            From
          </label>
          <Input id="audit-from" name="from" type="date" defaultValue={fromRaw} className="h-9 w-40" />
        </div>
        <div className="space-y-1">
          <label htmlFor="audit-to" className="text-xs font-medium text-muted-foreground">
            To
          </label>
          <Input id="audit-to" name="to" type="date" defaultValue={toRaw} className="h-9 w-40" />
        </div>
        <Button type="submit" variant="outline">
          Filter
        </Button>
        {action || entityType || fromRaw || toRaw ? (
          <Button type="button" variant="ghost" asChild>
            <Link href="/audit">Clear</Link>
          </Button>
        ) : null}
      </form>

      {result.problem ? (
        <ApiProblemState problem={result.problem} title="Could not load the audit log" />
      ) : (
        <AuditTable
          page={result.data}
          query={{ action, entityType, from: fromRaw, to: toRaw }}
        />
      )}
    </>
  );
}
