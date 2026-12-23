"use client";

import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { DataTable } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/states";
import { Badge } from "@/components/ui/badge";
import type { components } from "@/lib/api/schema";
import { formatDateTime, formatPaise, shortId } from "@/lib/format";
import { RetryButton } from "./retry-button";

type Schemas = components["schemas"];
type Paging = { page: number; pageSize: number; totalItems: number; query: Record<string, string | undefined> };

const BAD = new Set(["FAILED", "REJECTED", "EXPIRED"]);
const status = (value: string) => <Badge variant={BAD.has(value) ? "destructive" : "outline"}>{value}</Badge>;
const money = (paise: number | null | undefined, currency?: string) => <span className="tabular">{formatPaise(paise, currency)}</span>;
const id = (value?: string | null) => <span className="font-mono text-xs">{shortId(value)}</span>;
const when = (value?: string | null) => <span className="tabular">{formatDateTime(value)}</span>;

function bookingLink(bookingId: string, linkBookings: boolean) {
  return linkBookings ? (
    <Link href={`/bookings/${bookingId}`} className="font-mono text-xs text-primary hover:underline">
      {shortId(bookingId)}
    </Link>
  ) : (
    id(bookingId)
  );
}

function Table<T>({ rows, columns, paging, caption }: { rows: T[]; columns: ColumnDef<T, unknown>[]; paging: Paging; caption: string }) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      caption={caption}
      empty={<EmptyState title={`No ${caption.toLowerCase()}`} description="Nothing matches this view yet." />}
      pagination={{ ...paging, totalPages: Math.ceil(paging.totalItems / paging.pageSize), basePath: "/finance" }}
    />
  );
}

export function PaymentsTable({ rows, paging, linkBookings }: { rows: Schemas["PaymentOrderResponse"][]; paging: Paging; linkBookings: boolean }) {
  const columns: ColumnDef<Schemas["PaymentOrderResponse"], unknown>[] = [
    { id: "id", header: "Payment", cell: ({ row }) => id(row.original.id) },
    { id: "booking", header: "Booking", cell: ({ row }) => bookingLink(row.original.bookingId, linkBookings) },
    { id: "gateway", header: "Gateway ref", cell: ({ row }) => <span className="font-mono text-xs">{row.original.gatewayPaymentId ?? row.original.gatewayOrderId ?? "—"}</span> },
    { id: "amount", header: "Amount", cell: ({ row }) => money(row.original.amountPaise, row.original.currency) },
    { id: "status", header: "Status", cell: ({ row }) => status(row.original.status) },
    { id: "paidAt", header: "Paid", cell: ({ row }) => when(row.original.paidAt) },
  ];
  return <Table rows={rows} columns={columns} paging={paging} caption="Payments" />;
}

export function EscrowTable({ rows, paging, linkBookings }: { rows: Schemas["EscrowHoldResponse"][]; paging: Paging; linkBookings: boolean }) {
  const columns: ColumnDef<Schemas["EscrowHoldResponse"], unknown>[] = [
    { id: "booking", header: "Booking", cell: ({ row }) => bookingLink(row.original.bookingId, linkBookings) },
    { id: "amount", header: "Held", cell: ({ row }) => money(row.original.amountPaise) },
    { id: "discount", header: "Discount", cell: ({ row }) => money(row.original.discountPaise) },
    { id: "commission", header: "Commission", cell: ({ row }) => money(row.original.commissionPaise) },
    { id: "payable", header: "Specialist payable", cell: ({ row }) => money(row.original.specialistPayablePaise) },
    { id: "refunded", header: "Refunded", cell: ({ row }) => money(row.original.refundedPaise) },
    { id: "status", header: "Status", cell: ({ row }) => status(row.original.status) },
  ];
  return <Table rows={rows} columns={columns} paging={paging} caption="Escrow holds" />;
}

export function RefundsTable({ rows, paging, linkBookings, canRetry }: { rows: Schemas["RefundResponse"][]; paging: Paging; linkBookings: boolean; canRetry: boolean }) {
  const columns: ColumnDef<Schemas["RefundResponse"], unknown>[] = [
    { id: "booking", header: "Booking", cell: ({ row }) => bookingLink(row.original.bookingId, linkBookings) },
    { id: "amount", header: "Amount", cell: ({ row }) => money(row.original.amountPaise) },
    { accessorKey: "reason", header: "Reason" },
    { id: "status", header: "Status", cell: ({ row }) => status(row.original.status) },
    { id: "createdAt", header: "Requested", cell: ({ row }) => when(row.original.createdAt) },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (canRetry && row.original.status === "FAILED" ? <RetryButton kind="refund" id={row.original.id} /> : null),
    },
  ];
  return <Table rows={rows} columns={columns} paging={paging} caption="Refunds" />;
}

export function PayoutsTable({ rows, paging, canRetry }: { rows: Schemas["PayoutResponse"][]; paging: Paging; canRetry: boolean }) {
  const columns: ColumnDef<Schemas["PayoutResponse"], unknown>[] = [
    { id: "specialist", header: "Specialist", cell: ({ row }) => id(row.original.specialistId) },
    { id: "amount", header: "Amount", cell: ({ row }) => money(row.original.amountPaise) },
    { id: "status", header: "Status", cell: ({ row }) => status(row.original.status) },
    { id: "failure", header: "Failure", cell: ({ row }) => <span className="text-muted-foreground">{row.original.failureReason ?? "—"}</span> },
    { id: "createdAt", header: "Requested", cell: ({ row }) => when(row.original.createdAt) },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (canRetry && row.original.status === "FAILED" ? <RetryButton kind="payout" id={row.original.id} /> : null),
    },
  ];
  return <Table rows={rows} columns={columns} paging={paging} caption="Payouts" />;
}
