"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { components } from "@/lib/api/schema";
import { formatDateTime, formatPaise } from "@/lib/format";
import { setOfferStatus } from "../actions";

type Offer = components["schemas"]["OfferResponse"];

const rupees = (amount?: number | null) => (amount == null ? "—" : formatPaise(Math.round(amount * 100)));

function value(offer: Offer) {
  if (offer.discountType === "PERCENT") {
    return `${offer.discountValue}%${offer.maxDiscountAmount != null ? ` up to ${rupees(offer.maxDiscountAmount)}` : ""}`;
  }
  return `${rupees(offer.discountValue)} off`;
}

export function OffersTable({
  rows,
  scopeNames,
  canManage,
  pagination,
}: {
  rows: Offer[];
  /** "c:<id>" / "s:<id>" → display name, from the catalog. */
  scopeNames: Record<string, string>;
  canManage: boolean;
  pagination: { page: number; pageSize: number; totalItems: number; query: Record<string, string | undefined> };
}) {
  const columns: ColumnDef<Offer, unknown>[] = [
    {
      accessorKey: "name",
      header: "Offer",
      cell: ({ row }) => (
        <div>
          <p className="font-medium">{row.original.name}</p>
          <p className="font-mono text-xs text-muted-foreground">{row.original.code ?? "Automatic"}</p>
        </div>
      ),
    },
    {
      id: "value",
      header: "Value",
      cell: ({ row }) => (
        <div>
          <p className="tabular">{value(row.original)}</p>
          <p className="text-xs text-muted-foreground">Min order {rupees(row.original.minOrderAmount)}</p>
          {row.original.redemptionCount > 0 ? <p className="text-xs text-muted-foreground">Value locked after redemption</p> : null}
        </div>
      ),
    },
    {
      id: "scope",
      header: "Applies to",
      cell: ({ row }) =>
        row.original.subServiceId != null
          ? (scopeNames[`s:${row.original.subServiceId}`] ?? `Sub-category ${row.original.subServiceId}`)
          : row.original.categoryId != null
            ? (scopeNames[`c:${row.original.categoryId}`] ?? `Category ${row.original.categoryId}`)
            : "All services",
    },
    { accessorKey: "audience", header: "Audience", cell: ({ row }) => (row.original.audience === "NEW_USER" ? "New users" : "All users") },
    {
      id: "validity",
      header: "Valid",
      cell: ({ row }) => (
        <span className="text-xs">
          {formatDateTime(row.original.validFrom)}
          <br />→ {formatDateTime(row.original.validTo)}
        </span>
      ),
    },
    {
      id: "limits",
      header: "Used / limits",
      cell: ({ row }) => (
        <span className="tabular text-xs">
          {row.original.redemptionCount} / {row.original.totalLimit ?? "∞"} total · {row.original.perUserLimit ?? "∞"} per user
        </span>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <Badge variant={row.original.status === "ACTIVE" ? "secondary" : "outline"}>{row.original.status}</Badge>,
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => {
        if (!canManage) return null;
        const pausing = row.original.status === "ACTIVE";
        return (
          <ConfirmDialog
            trigger={<Button size="xs" variant="outline">{pausing ? "Pause" : "Resume"}</Button>}
            title={`${pausing ? "Pause" : "Resume"} ${row.original.name}?`}
            description={pausing ? "New bookings stop getting this discount. Existing reservations are unaffected." : "New bookings can use this offer again within its validity and limits."}
            confirmLabel={pausing ? "Pause offer" : "Resume offer"}
            requireReason={false}
            onConfirm={() => setOfferStatus(row.original.id, pausing ? "PAUSED" : "ACTIVE")}
          />
        );
      },
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={rows}
      caption="Offers"
      empty={<EmptyState title="No offers" description="Create an offer to discount bookings." />}
      pagination={{ ...pagination, totalPages: Math.ceil(pagination.totalItems / pagination.pageSize), basePath: "/offers" }}
    />
  );
}
