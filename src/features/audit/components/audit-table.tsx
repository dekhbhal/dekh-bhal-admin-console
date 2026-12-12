"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/states";
import type { components } from "@/lib/api/schema";
import { formatDateTime } from "@/lib/format";

type AuditRecord = components["schemas"]["AuditRecord"];
type AuditRecordPage = components["schemas"]["AuditRecordPage"];

const columns: ColumnDef<AuditRecord, unknown>[] = [
  {
    accessorKey: "at",
    header: "When",
    cell: ({ row }) => <span className="tabular">{formatDateTime(row.original.at)}</span>,
  },
  { id: "actor", header: "Person", cell: ({ row }) => row.original.actor.name },
  { accessorKey: "action", header: "Action", cell: ({ row }) => <span className="font-mono text-xs">{row.original.action}</span> },
  {
    id: "entity",
    header: "Entity",
    cell: ({ row }) => `${row.original.entityType} · ${row.original.entityId}`,
  },
  {
    accessorKey: "reason",
    header: "Reason",
    cell: ({ row }) => row.original.reason ?? "—",
  },
];

export function AuditTable({
  page,
  query,
}: {
  page: AuditRecordPage;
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
        totalItems: page.totalItems,
        totalPages: page.totalPages,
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
