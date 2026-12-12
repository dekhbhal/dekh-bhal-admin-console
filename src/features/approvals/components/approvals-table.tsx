"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/states";
import { Badge } from "@/components/ui/badge";
import type { components } from "@/lib/api/schema";
import { formatDateTime } from "@/lib/format";
import { ApprovalActions } from "./approval-actions";

type ApprovalRequest = components["schemas"]["ApprovalRequest"];
type ApprovalRequestPage = components["schemas"]["ApprovalRequestPage"];

const TYPE_LABEL: Record<ApprovalRequest["type"], string> = {
  SUPER_ADMIN_GRANT: "Super Admin grant",
  REFUND: "Refund",
  PAYOUT: "Payout",
};

const STATUS_VARIANT: Record<ApprovalRequest["status"], "secondary" | "outline" | "destructive"> = {
  PENDING: "outline",
  APPROVED: "secondary",
  REJECTED: "destructive",
  CANCELLED: "destructive",
};

const columns: ColumnDef<ApprovalRequest, unknown>[] = [
  {
    accessorKey: "type",
    header: "Request",
    cell: ({ row }) => <Badge variant="outline">{TYPE_LABEL[row.original.type]}</Badge>,
  },
  { accessorKey: "summary", header: "Summary" },
  { id: "requestedBy", header: "Requested by", cell: ({ row }) => row.original.requestedBy.name },
  {
    accessorKey: "requestedAt",
    header: "Requested",
    cell: ({ row }) => <span className="tabular">{formatDateTime(row.original.requestedAt)}</span>,
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => (
      <Badge variant={STATUS_VARIANT[row.original.status]}>{row.original.status}</Badge>
    ),
  },
  {
    id: "canDecide",
    header: "Your decision",
    cell: ({ row }) =>
      row.original.canDecide ? (
        <span className="text-xs font-medium text-primary">Ready to decide</span>
      ) : (
        <span className="text-xs text-muted-foreground">
          {row.original.status === "PENDING" ? "Second approver only" : "—"}
        </span>
      ),
  },
  {
    id: "actions",
    header: "",
    cell: ({ row }) => <ApprovalActions request={row.original} />,
  },
];

export function ApprovalsTable({
  page,
  query,
}: {
  page: ApprovalRequestPage;
  query: { status?: string; type?: string };
}) {
  return (
    <DataTable
      columns={columns}
      data={page.items}
      caption="Approval requests"
      pagination={{
        page: page.page,
        pageSize: page.size,
        totalItems: page.totalItems,
        totalPages: page.totalPages,
        basePath: "/approvals",
        query,
      }}
      empty={
        <EmptyState
          title="No approvals waiting"
          description="Refunds, payouts and role grants that need a second person appear here. You cannot approve your own request."
        />
      }
    />
  );
}
