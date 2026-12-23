"use client";

import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { DataTable } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatAge, formatDateTime } from "@/lib/format";
import { SuspendDialog } from "./suspend-dialog";

export type SpecialistRow = {
  specialistId: string;
  name: string;
  onboardingStatus: string;
  pendingCount: number;
  oldestPendingAt: string;
  nextExpiry: string | null;
};

const STATUS_VARIANT: Record<string, "secondary" | "outline" | "destructive"> = {
  SUSPENDED: "destructive",
  ELIGIBLE: "secondary",
  IN_REVIEW: "outline",
};

export function SpecialistsTable({
  rows,
  canSuspend,
  canRequest,
}: {
  rows: SpecialistRow[];
  canSuspend: boolean;
  canRequest: boolean;
}) {
  const columns: ColumnDef<SpecialistRow, unknown>[] = [
    {
      accessorKey: "name",
      header: "Specialist",
      cell: ({ row }) => (
        <Link
          href={`/verification/${row.original.specialistId}`}
          className="font-medium text-primary hover:underline"
        >
          {row.original.name}
        </Link>
      ),
    },
    {
      accessorKey: "onboardingStatus",
      header: "Status",
      cell: ({ row }) => (
        <Badge variant={STATUS_VARIANT[row.original.onboardingStatus] ?? "outline"}>
          {row.original.onboardingStatus}
        </Badge>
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
      accessorKey: "nextExpiry",
      header: "Next document expiry",
      cell: ({ row }) => <span className="tabular">{formatDateTime(row.original.nextExpiry)}</span>,
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => {
        const suspended = row.original.onboardingStatus === "SUSPENDED";
        return (
          <span className="flex flex-wrap gap-1">
            <Button variant="ghost" size="xs" asChild>
              <Link href={`/verification/${row.original.specialistId}`}>Review</Link>
            </Button>
            {canSuspend ? (
              <SuspendDialog
                specialistId={row.original.specialistId}
                specialistName={row.original.name}
                mode={suspended ? "reinstate" : "suspend"}
              />
            ) : canRequest && !suspended ? (
              <SuspendDialog
                specialistId={row.original.specialistId}
                specialistName={row.original.name}
                mode="request"
              />
            ) : null}
          </span>
        );
      },
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={rows}
      caption="Specialists in verification"
      empty={
        <EmptyState
          title="No specialists to show"
          description="Specialists with pending verification appear here. No one matches this search."
        />
      }
    />
  );
}
