"use client";

import { flexRender, getCoreRowModel, useReactTable, type ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type Pagination = {
  /** Zero-based page index, matching the API contract. */
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  basePath: string;
  /** Filters and sort to preserve when changing page. */
  query?: Record<string, string | undefined>;
};

type DataTableProps<T> = {
  columns: ColumnDef<T, unknown>[];
  data: T[];
  empty: ReactNode;
  caption?: string;
  pagination?: Pagination;
};

function hrefForPage(pagination: Pagination, page: number) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(pagination.query ?? {})) {
    if (value) params.set(key, value);
  }
  params.set("page", String(page));
  return `${pagination.basePath}?${params}`;
}

export function DataTable<T>({ columns, data, empty, caption, pagination }: DataTableProps<T>) {
  // TanStack Table's hook is not React Compiler compatible; this component is excluded from memoization.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({ data, columns, getCoreRowModel: getCoreRowModel() });

  if (data.length === 0) return <>{empty}</>;

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-lg border bg-card">
        <Table>
          {caption ? <caption className="sr-only">{caption}</caption> : null}
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id} className="text-xs font-medium text-muted-foreground">
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.map((row) => (
              <TableRow key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {pagination && pagination.totalPages > 1 ? (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <p className="tabular">
            Page {pagination.page + 1} of {pagination.totalPages}
            <span className="ml-2 text-xs">({pagination.totalItems} total)</span>
          </p>
          <div className="flex gap-2">
            {pagination.page > 0 ? (
              <Button variant="outline" size="sm" asChild>
                <Link href={hrefForPage(pagination, pagination.page - 1)}>Previous</Link>
              </Button>
            ) : (
              <Button variant="outline" size="sm" disabled>
                Previous
              </Button>
            )}
            {pagination.page < pagination.totalPages - 1 ? (
              <Button variant="outline" size="sm" asChild>
                <Link href={hrefForPage(pagination, pagination.page + 1)}>Next</Link>
              </Button>
            ) : (
              <Button variant="outline" size="sm" disabled>
                Next
              </Button>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
