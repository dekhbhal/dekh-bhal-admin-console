"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/states";
import { Badge } from "@/components/ui/badge";
import type { components } from "@/lib/api/schema";
import { formatDateTime } from "@/lib/format";
import { StaffRowActions } from "./staff-row-actions";

type StaffUser = components["schemas"]["StaffResponse"];
type StaffPage = components["schemas"]["StaffPage"];
type Role = components["schemas"]["RoleResponse"];

const STATUS_VARIANT: Record<StaffUser["status"], "secondary" | "outline" | "destructive"> = {
  ACTIVE: "secondary",
  INVITED: "outline",
  DISABLED: "destructive",
};

const baseColumns: ColumnDef<StaffUser, unknown>[] = [
  {
    accessorKey: "name",
    header: "Name",
    cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
  },
  { accessorKey: "email", header: "Email" },
  {
    accessorKey: "roles",
    header: "Roles",
    cell: ({ row }) => row.original.roles.join(", ") || "—",
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => (
      <Badge variant={STATUS_VARIANT[row.original.status]}>{row.original.status}</Badge>
    ),
  },
  {
    accessorKey: "lastLoginAt",
    header: "Last sign-in",
    cell: ({ row }) => <span className="tabular">{formatDateTime(row.original.lastLoginAt)}</span>,
  },
];

export function StaffTable({ page, roles }: { page: StaffPage; roles: Role[] }) {
  const columns: ColumnDef<StaffUser, unknown>[] = [
    ...baseColumns,
    {
      id: "actions",
      header: "",
      cell: ({ row }) => <StaffRowActions staff={row.original} roles={roles} />,
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={page.items}
      caption="Staff accounts"
      pagination={{
        page: page.page,
        pageSize: page.size,
        totalItems: page.total,
        totalPages: Math.max(1, Math.ceil(page.total / page.size)),
        basePath: "/staff",
      }}
      empty={
        <EmptyState
          title="No staff accounts yet"
          description="Invite your first staff member to get started."
        />
      }
    />
  );
}
