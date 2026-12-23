"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/states";
import type { components } from "@/lib/api/schema";
import { formatDateTime } from "@/lib/format";

type AuditRecord = components["schemas"]["AuditResponse"];
type AuditPage = components["schemas"]["AuditPage"];

const columns: ColumnDef<AuditRecord, unknown>[] = [
  {
    accessorKey: "createdAt",
    header: "When",
    cell: ({ row }) => <span className="tabular">{formatDateTime(row.original.createdAt)}</span>,
  },
  {
    id: "actor",
    header: "Actor",
    cell: ({ row }) => (
      <span className="font-mono text-xs" title={row.original.actorStaffId ?? undefined}>
        {row.original.actorStaffId ? row.original.actorStaffId.slice(0, 8) : "System"}
      </span>
    ),
  },
  {
    accessorKey: "action",
    header: "Action",
    cell: ({ row }) => <span className="font-mono text-xs">{row.original.action}</span>,
  },
  {
    id: "entity",
    header: "Entity",
    cell: ({ row }) =>
      `${row.original.entityType} · ${row.original.entityId ? row.original.entityId.slice(0, 8) : "—"}`,
  },
  {
    id: "change",
    header: "Change",
    cell: ({ row }) => (
      <span className="tabular text-xs">
        {row.original.previousStatus ?? "—"} → {row.original.newStatus ?? "—"}
      </span>
    ),
  },
  {
    accessorKey: "reason",
    header: "Reason",
    cell: ({ row }) => row.original.reason ?? row.original.notes ?? "—",
  },
];

export function AuditTable({
  page,
  query,
}: {
  page: AuditPage;
  query: { action?: string; entityType?: string; from?: string; to?: string };
}) {
  return (
    <DataTable
      columns={columns}
      data={page.items}
      caption="Audit log"
      pagination={{
        page: page.page,
        pageSize: page.size,
        totalItems: page.total,
        totalPages: Math.max(1, Math.ceil(page.total / page.size)),
        basePath: "/audit",
        query,
      }}
      empty={
        <EmptyState
          title="No audit entries yet"
          description="Every sensitive action is recorded with who, what, before, after and why. No entry matches these filters."
        />
      }
    />
  );
}
