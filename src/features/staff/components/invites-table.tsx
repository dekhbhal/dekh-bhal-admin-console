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

type Invite = components["schemas"]["InviteSummary"];
type InvitePage = components["schemas"]["InvitePage"];

const STATUS_VARIANT: Record<Invite["status"], "secondary" | "outline" | "destructive"> = {
  PENDING: "outline",
  ACCEPTED: "secondary",
  REVOKED: "destructive",
};

const columns: ColumnDef<Invite, unknown>[] = [
  { accessorKey: "email", header: "Email" },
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
      caption="Staff invites"
      empty={
        <EmptyState
          title="No invites yet"
          description="Invite a staff member to create a time-limited link."
        />
      }
    />
  );
}
