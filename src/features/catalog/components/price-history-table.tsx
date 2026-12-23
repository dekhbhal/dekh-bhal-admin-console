"use client";

import { DataTable } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/states";
import { Badge } from "@/components/ui/badge";
import type { components } from "@/lib/api/schema";
import { formatDateTime } from "@/lib/format";

type Price = components["schemas"]["PriceResponse"];

export function PriceHistoryTable({ prices }: { prices: Price[] }) {
  return (
    <DataTable
      caption="Price history"
      data={prices}
      columns={[
        {
          accessorKey: "amount",
          header: "Amount",
          cell: ({ row }) => (
            <span className="tabular">
              {row.original.amount} {row.original.currency}
            </span>
          ),
        },
        {
          accessorKey: "unit",
          header: "Unit",
          cell: ({ row }) => <Badge variant="outline">{row.original.unit}</Badge>,
        },
        {
          accessorKey: "commissionPercent",
          header: "Commission",
          cell: ({ row }) => <span className="tabular">{row.original.commissionPercent}%</span>,
        },
        {
          accessorKey: "effectiveFrom",
          header: "Effective from",
          cell: ({ row }) => <span className="tabular">{formatDateTime(row.original.effectiveFrom)}</span>,
        },
        {
          accessorKey: "createdBy",
          header: "Created by",
          cell: ({ row }) => (
            <span className="font-mono text-xs" title={row.original.createdBy}>
              {row.original.createdBy.slice(0, 8)}
            </span>
          ),
        },
      ]}
      empty={<EmptyState title="No prices yet" description="Add the first price to activate this sub-category." />}
    />
  );
}
