"use client";

import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { DataTable } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { components } from "@/lib/api/schema";
import { formatAge, formatDateTime } from "@/lib/format";
import { ClaimButton } from "./claim-button";

type QueueItem = components["schemas"]["QueueItem"];
type QueuePage = components["schemas"]["QueuePage"];

export type QueueRow = QueueItem & { specialistName: string };

function claimCell(row: QueueRow, viewerId: string, canDecide: boolean) {
  if (row.claimedBy === viewerId) {
    return <Badge variant="secondary">Claimed by you</Badge>;
  }
  if (row.claimedBy && !row.claimExpired) {
    return (
      <span className="text-xs text-muted-foreground">
        Claimed by <span className="font-mono">{row.claimedBy.slice(0, 8)}</span> until{" "}
        <span className="tabular">{formatDateTime(row.claimExpiresAt)}</span>
      </span>
    );
  }
  return (
    <span className="flex flex-wrap items-center gap-2">
      <span className="text-xs text-muted-foreground">{row.claimedBy ? "Claim expired" : "Available"}</span>
      {canDecide ? <ClaimButton specialistId={row.specialistId} /> : null}
    </span>
  );
}

export function QueueTable({
  page,
  names,
  viewerId,
  canDecide,
  query,
}: {
  page: QueuePage;
  names: Record<string, string>;
  viewerId: string;
  canDecide: boolean;
  query: { tier?: string; mine?: string };
}) {
  const rows: QueueRow[] = page.items.map((item) => ({
    ...item,
    specialistName: names[item.specialistId] ?? item.specialistId.slice(0, 8),
  }));

  const columns: ColumnDef<QueueRow, unknown>[] = [
    {
      accessorKey: "specialistName",
      header: "Specialist",
      cell: ({ row }) => (
        <Link
          href={`/verification/${row.original.specialistId}`}
          className="font-medium text-primary hover:underline"
        >
          {row.original.specialistName}
        </Link>
      ),
    },
    { accessorKey: "pendingCount", header: "Pending documents" },
    {
      accessorKey: "oldestPendingAt",
      header: "Oldest pending",
      cell: ({ row }) => (
        <span className="tabular">
          {formatDateTime(row.original.oldestPendingAt)} ({formatAge(row.original.oldestPendingAt)})
        </span>
      ),
    },
    {
      id: "claim",
      header: "Claim",
      cell: ({ row }) => claimCell(row.original, viewerId, canDecide),
    },
    {
      id: "review",
      header: "",
      cell: ({ row }) => (
        <Button variant="ghost" size="xs" asChild>
          <Link href={`/verification/${row.original.specialistId}`}>Review</Link>
        </Button>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={rows}
      caption="Verification queue"
      pagination={{
        page: page.page,
        pageSize: page.size,
        totalItems: page.total,
        totalPages: Math.max(1, Math.ceil(page.total / page.size)),
        basePath: "/verification",
        query,
      }}
      empty={
        <EmptyState
          title="The verification queue is clear"
          description="New specialist submissions appear here, oldest first. Claiming a case locks it to one verifier."
        />
      }
    />
  );
}
