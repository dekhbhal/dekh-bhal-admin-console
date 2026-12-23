"use client";

import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { DataTable } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/states";
import { Badge } from "@/components/ui/badge";
import type { components } from "@/lib/api/schema";
import { formatDateTime, shortId } from "@/lib/format";

type Incident = components["schemas"]["IncidentResponse"];

export function SeverityBadge({ severity }: { severity: string }) {
  return (
    <Badge variant={severity === "CRITICAL" || severity === "HIGH" ? "destructive" : "outline"}>{severity}</Badge>
  );
}

const columns: ColumnDef<Incident, unknown>[] = [
  {
    accessorKey: "category",
    header: "Incident",
    cell: ({ row }) => (
      <Link href={`/incidents/${row.original.id}`} className="font-medium text-primary hover:underline">
        {row.original.category} · {shortId(row.original.id)}
      </Link>
    ),
  },
  { accessorKey: "severity", header: "Severity", cell: ({ row }) => <SeverityBadge severity={row.original.severity} /> },
  { accessorKey: "status", header: "Status", cell: ({ row }) => <Badge variant="outline">{row.original.status}</Badge> },
  { id: "booking", header: "Booking", cell: ({ row }) => <span className="font-mono text-xs">{shortId(row.original.bookingId)}</span> },
  { id: "specialist", header: "Specialist", cell: ({ row }) => <span className="font-mono text-xs">{shortId(row.original.specialistId)}</span> },
  { accessorKey: "createdAt", header: "Logged", cell: ({ row }) => formatDateTime(row.original.createdAt) },
];

export function IncidentsTable({
  rows,
  pagination,
}: {
  rows: Incident[];
  pagination: { page: number; pageSize: number; totalItems: number; query: Record<string, string | undefined> };
}) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      caption="Safety incidents"
      empty={<EmptyState title="No incidents match" description="Nothing logged for these filters." />}
      pagination={{ ...pagination, totalPages: Math.ceil(pagination.totalItems / pagination.pageSize), basePath: "/incidents" }}
    />
  );
}
