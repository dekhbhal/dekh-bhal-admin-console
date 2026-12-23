"use client";

import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { DataTable } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/states";
import { Badge } from "@/components/ui/badge";
import type { components } from "@/lib/api/schema";
import { formatDateTime } from "@/lib/format";

type User = components["schemas"]["UserSummary"];

const columns: ColumnDef<User, unknown>[] = [
  {
    accessorKey: "fullName",
    header: "Name",
    cell: ({ row }) => (
      <Link href={`/users/${row.original.id}`} className="font-medium text-primary hover:underline">
        {row.original.fullName ?? row.original.id.slice(0, 8)}
      </Link>
    ),
  },
  { accessorKey: "phoneMasked", header: "Phone", cell: ({ row }) => <span className="font-mono text-xs">{row.original.phoneMasked ?? "—"}</span> },
  { accessorKey: "emailMasked", header: "Email", cell: ({ row }) => <span className="font-mono text-xs">{row.original.emailMasked ?? "—"}</span> },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => <Badge variant={row.original.status === "ACTIVE" ? "secondary" : "outline"}>{row.original.status}</Badge>,
  },
  { accessorKey: "createdAt", header: "Joined", cell: ({ row }) => formatDateTime(row.original.createdAt) },
];

export function UsersTable({
  rows,
  pagination,
}: {
  rows: User[];
  pagination: { page: number; pageSize: number; totalItems: number; query: Record<string, string | undefined> };
}) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      caption="Users"
      empty={<EmptyState title="No users match" description="Search by name or the last digits of a phone number." />}
      pagination={{ ...pagination, totalPages: Math.ceil(pagination.totalItems / pagination.pageSize), basePath: "/users" }}
    />
  );
}
