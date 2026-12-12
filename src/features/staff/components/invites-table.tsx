"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/states";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { components } from "@/lib/api/schema";
import { formatDateTime } from "@/lib/format";
import { revokeStaffInvite } from "../actions";

type Invite = components["schemas"]["Invite"];
type InvitePage = components["schemas"]["InvitePage"];

const STATUS_VARIANT: Record<Invite["status"], "secondary" | "outline" | "destructive"> = {
  PENDING: "outline",
  ACCEPTED: "secondary",
  EXPIRED: "destructive",
  REVOKED: "destructive",
};

const columns: ColumnDef<Invite, unknown>[] = [
  { accessorKey: "email", header: "Email" },
  { accessorKey: "name", header: "Name" },
  {
    id: "roles",
    header: "Role",
    cell: ({ row }) =>
      row.original.roles.map((role) => role.roleName ?? role.roleId.slice(0, 8)).join(", ") || "—",
  },
  {
    accessorKey: "expiresAt",
    header: "Expires",
    cell: ({ row }) => <span className="tabular">{formatDateTime(row.original.expiresAt)}</span>,
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => (
      <Badge variant={STATUS_VARIANT[row.original.status]}>{row.original.status}</Badge>
    ),
  },
  {
    id: "actions",
    header: "",
    cell: ({ row }) =>
      row.original.status === "PENDING" ? (
        <ConfirmDialog
          trigger={
            <Button variant="ghost" size="xs">
              Revoke
            </Button>
          }
          title={`Revoke the invite for ${row.original.email}?`}
          description="The invite link stops working immediately."
          confirmLabel="Revoke invite"
          requireReason={false}
          destructive
          onConfirm={() => revokeStaffInvite(row.original.id)}
        />
      ) : null,
  },
];

export function InvitesTable({ page }: { page: InvitePage }) {
  return (
    <DataTable
      columns={columns}
      data={page.items}
      caption="Pending invites"
      empty={
        <EmptyState
          title="No pending invites"
          description="Invite a staff member to create a time-limited link. Super Admin invites need a second approver."
        />
      }
    />
  );
}
