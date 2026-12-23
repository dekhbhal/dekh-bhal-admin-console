import type { NextRequest } from "next/server";
import { adminApi } from "@/lib/api/client";
import { isApiProblem } from "@/lib/api/problem";
import { toCsv } from "@/lib/csv";
import { hasPermission } from "@/lib/auth/permissions";
import { getSession } from "@/lib/auth/session";

type Row = Record<string, unknown>;
type Page = { items: Row[]; total: number };

// Columns are exported exactly as the API returns them, so masking stays the backend's decision.
const EXPORTS: Record<string, { columns: string[]; load: (token: string, page: number) => Promise<Page> }> = {
  payments: {
    columns: ["id", "bookingId", "gateway", "gatewayOrderId", "gatewayPaymentId", "amountPaise", "currency", "status", "paidAt", "createdAt"],
    load: (token, page) => adminApi.payments(token, { page, size: 200 }),
  },
  escrow: {
    columns: ["id", "bookingId", "paymentOrderId", "amountPaise", "discountPaise", "commissionPaise", "specialistPayablePaise", "refundedPaise", "status", "createdAt", "releasedAt"],
    load: (token, page) => adminApi.escrow(token, { page, size: 200 }),
  },
  refunds: {
    columns: ["id", "bookingId", "paymentOrderId", "approvalId", "amountPaise", "reason", "status", "gatewayRefundId", "createdAt", "processedAt"],
    load: (token, page) => adminApi.refunds(token, { page, size: 200 }),
  },
  payouts: {
    columns: ["id", "specialistId", "accountId", "approvalId", "amountPaise", "status", "gatewayRef", "failureReason", "createdAt", "processedAt"],
    load: (token, page) => adminApi.payouts(token, { page, size: 200 }),
  },
};

// shortcut: pages through the list API in the request (max 50 × 200 rows); move to a backend export job past that.
const MAX_PAGES = 50;

export async function GET(request: NextRequest) {
  const type = request.nextUrl.searchParams.get("type") ?? "";
  const spec = EXPORTS[type];
  if (!spec) return new Response("Unknown export type", { status: 400 });

  try {
    const session = await getSession();
    if (!session) return new Response("Sign in again", { status: 401 });
    if (!hasPermission(session.permissions, "finance:view")) return new Response("Forbidden", { status: 403 });

    const rows: Row[] = [];
    for (let page = 0; page < MAX_PAGES; page += 1) {
      const result = await spec.load(session.token, page);
      rows.push(...result.items);
      if (rows.length >= result.total || result.items.length === 0) break;
    }

    const csv = toCsv(spec.columns, rows.map((row) => spec.columns.map((column) => row[column])));
    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${type}-${new Date().toISOString().slice(0, 10)}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    if (isApiProblem(error)) return new Response(error.detail ?? error.title, { status: error.status });
    throw error;
  }
}
