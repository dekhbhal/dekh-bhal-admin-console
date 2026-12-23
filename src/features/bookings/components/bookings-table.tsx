"use client";

import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { DataTable } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/states";
import type { components } from "@/lib/api/schema";
import { formatDateTime, formatPaise, shortId } from "@/lib/format";
import { BookingStatus } from "./booking-status";

type Booking = components["schemas"]["AdminBookingDetail"];

const columns: ColumnDef<Booking, unknown>[] = [
  {
    accessorKey: "bookingId",
    header: "Booking",
    cell: ({ row }) => (
      <Link href={`/bookings/${row.original.bookingId}`} className="font-mono text-xs font-medium text-primary hover:underline">
        {shortId(row.original.bookingId)}
      </Link>
    ),
  },
  { accessorKey: "status", header: "Status", cell: ({ row }) => <BookingStatus status={row.original.status} /> },
  {
    id: "service",
    header: "Service",
    cell: ({ row }) => row.original.subServiceCode ?? row.original.categoryCode ?? "—",
  },
  { accessorKey: "slotStartAt", header: "Slot start", cell: ({ row }) => formatDateTime(row.original.slotStartAt) },
  {
    id: "specialist",
    header: "Specialist",
    cell: ({ row }) => <span className="font-mono text-xs">{shortId(row.original.assignedSpecialistId)}</span>,
  },
  { id: "offers", header: "Offers", cell: ({ row }) => <span className="tabular">{row.original.offers.length}</span> },
  { accessorKey: "paymentStatus", header: "Payment" },
  {
    id: "amount",
    header: "Payable",
    cell: ({ row }) => <span className="tabular">{formatPaise(row.original.amountPayablePaise, row.original.currency)}</span>,
  },
];

export function BookingsTable({
  rows,
  pagination,
}: {
  rows: Booking[];
  pagination: { page: number; pageSize: number; totalItems: number; query: Record<string, string | undefined> };
}) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      caption="Bookings"
      empty={<EmptyState title="No bookings match" description="Change the filters or wait for new requests." />}
      pagination={{
        ...pagination,
        totalPages: Math.ceil(pagination.totalItems / pagination.pageSize),
        basePath: "/bookings",
      }}
    />
  );
}
