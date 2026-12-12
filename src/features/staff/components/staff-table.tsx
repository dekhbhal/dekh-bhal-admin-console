"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/states";
import { Badge } from "@/components/ui/badge";
import type { components } from "@/lib/api/schema";
import { formatDateTime } from "@/lib/format";
import { StaffRowActions } from "./staff-row-actions";

type StaffUser = components["schemas"]["StaffUser"];
type StaffUserPage = components["schemas"]["StaffUserPage"];
type Role = components["schemas"]["Role"];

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
    id: "roles",
    header: "Roles",
    cell: ({ row }) =>
      row.original.roles.map((role) => role.roleName ?? role.roleId.slice(0, 8)).join(", ") || "—",
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => (
      <Badge variant={STATUS_VARIANT[row.original.status]}>{row.original.status}</Badge>
    ),
  },
  {
    accessorKey: "mfaEnrolled",
    header: "MFA",
    cell: ({ row }) => (row.original.mfaEnrolled ? "Enrolled" : "Not enrolled"),
  },
  {
    accessorKey: "lastLoginAt",
    header: "Last sign-in",
    cell: ({ row }) => <span className="tabular">{formatDateTime(row.original.lastLoginAt)}</span>,
  },
];

export function StaffTable({
  page,
  query,
  roles,
}: {
  page: StaffUserPage;
  query: { q?: string; status?: string };
  roles: Role[];
}) {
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
        totalItems: page.totalItems,
        totalPages: page.totalPages,
        basePath: "/staff",
        query,
      }}
      empty={
        <EmptyState
          title="No staff accounts to show"
          description="No account matches these filters. Clear the search or invite someone."
        />
      }
    />
  );
}
