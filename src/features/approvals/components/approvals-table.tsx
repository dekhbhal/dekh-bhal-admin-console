"use client";

import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { DataTable } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/states";
import { Badge } from "@/components/ui/badge";
import type { components } from "@/lib/api/schema";
import type { Permission } from "@/lib/auth/permissions";
import { formatDateTime } from "@/lib/format";
import { APPROVAL_DECIDE_PERMISSION, type ApprovalRequest } from "../decide-permission";
import { ApprovalActions } from "./approval-actions";

type ApprovalPage = components["schemas"]["ApprovalPage"];

const TYPE_LABEL: Record<ApprovalRequest["type"], string> = {
  SUPER_ADMIN_GRANT: "Super Admin grant",
  SPECIALIST_SUSPENSION: "Specialist suspension",
  REFUND: "Refund",
  PAYOUT: "Payout",
};

const STATUS_VARIANT: Record<ApprovalRequest["status"], "secondary" | "destructive"> = {
  PENDING: "secondary",
  APPROVED: "secondary",
  REJECTED: "destructive",
};

function canDecide(request: ApprovalRequest, viewer: { id: string; permissions: Permission[] }) {
  return (
    request.status === "PENDING" &&
    request.requestedBy !== viewer.id &&
    viewer.permissions.includes(APPROVAL_DECIDE_PERMISSION[request.type])
  );
}

/** Money context joined from refunds/payouts by approvalId; the approval itself carries no subject. */
export type ApprovalContext = { text: string; href?: string };

export function ApprovalsTable({
  page,
  query,
  viewer,
  context = {},
}: {
  page: ApprovalPage;
  query: { status?: string };
  viewer: { id: string; permissions: Permission[] };
  context?: Record<string, ApprovalContext>;
}) {
  const columns: ColumnDef<ApprovalRequest, unknown>[] = [
    {
      accessorKey: "type",
      header: "Request",
      cell: ({ row }) => <Badge variant="outline">{TYPE_LABEL[row.original.type]}</Badge>,
    },
    {
      accessorKey: "summary",
      header: "Summary",
      cell: ({ row }) => {
        const item = context[row.original.id];
        return (
          <div className="space-y-0.5">
            <p>{row.original.summary}</p>
            {item?.href ? (
              <Link href={item.href} className="block text-xs text-primary hover:underline">
                {item.text}
              </Link>
            ) : item ? (
              <p className="text-xs text-muted-foreground">{item.text}</p>
            ) : null}
          </div>
        );
      },
    },
    {
      accessorKey: "reason",
      header: "Reason",
      cell: ({ row }) => <span className="text-muted-foreground">{row.original.reason}</span>,
    },
    {
      accessorKey: "requestedBy",
      header: "Requested by",
      cell: ({ row }) => (
        <span className="font-mono text-xs" title={row.original.requestedBy}>
          {row.original.requestedBy.slice(0, 8)}
        </span>
      ),
    },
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
      id: "decision",
      header: "Your decision",
      cell: ({ row }) =>
        canDecide(row.original, viewer) ? (
          <span className="text-xs font-medium text-primary">Ready to decide</span>
        ) : row.original.status === "PENDING" && row.original.requestedBy === viewer.id ? (
          <span className="text-xs text-muted-foreground">Your request · another person must decide</span>
        ) : row.original.status === "PENDING" ? (
          <span className="text-xs text-muted-foreground">Second approver only</span>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <ApprovalActions request={row.original} canDecide={canDecide(row.original, viewer)} />
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={page.items}
      caption="Approval requests"
      pagination={{
        page: page.page,
        pageSize: page.size,
        totalItems: page.total,
        totalPages: Math.max(1, Math.ceil(page.total / page.size)),
        basePath: "/approvals",
        query,
      }}
      empty={
        <EmptyState
          title="No approval requests"
          description="Refunds, payouts and role grants that need a second person appear here. You cannot approve your own request."
        />
      }
    />
  );
}
