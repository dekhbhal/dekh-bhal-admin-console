import { BOOKING_IDS, findBookingById, type MockCtx } from "./mock-ops";
import type { components } from "./schema";

type Schemas = components["schemas"];
type Refund = Schemas["RefundResponse"];
type Payout = Schemas["PayoutResponse"];
type Offer = Schemas["OfferResponse"];
type Actor = { id: string };

/** Hook mock.ts provides so money requests go through the shared approval workflow. */
export type MoneyCtx = MockCtx & {
  createApproval(actor: Actor, type: "REFUND" | "PAYOUT", summary: string, reason: string, subject: Record<string, unknown>): string;
};

/**
 * Phase 4 contract-shaped fixtures: payments, escrow, refunds, payouts, reconciliation, offers.
 * Money is integer paise; offer amounts are rupees, as in the contract. All synthetic.
 */

const minute = 60_000;
const at = (offsetMinutes: number) => new Date(Date.now() + offsetMinutes * minute).toISOString();
const SPEC = { ravi: "50000000-0000-4000-8000-000000000002", sana: "50000000-0000-4000-8000-000000000003" };
const SEEDED_REFUND_APPROVAL = "30000000-0000-4000-8000-000000000002";
let seq = 100;
const nextId = (prefix: string) => `${prefix}-0000-4000-8000-${String(++seq).padStart(12, "0")}`;

const payments: Schemas["PaymentOrderResponse"][] = [
  { id: "64000000-0000-4000-8000-000000000001", bookingId: BOOKING_IDS.completed, gateway: "RAZORPAY", gatewayOrderId: "order_mock_001", gatewayPaymentId: "pay_mock_001", amountPaise: 50000, currency: "INR", status: "PAID", paidAt: at(-4290), createdAt: at(-4300) },
  { id: "64000000-0000-4000-8000-000000000002", bookingId: BOOKING_IDS.inProgress, gateway: "RAZORPAY", gatewayOrderId: "order_mock_002", gatewayPaymentId: "pay_mock_002", amountPaise: 35000, currency: "INR", status: "PAID", paidAt: at(-1595), createdAt: at(-1600) },
  { id: "64000000-0000-4000-8000-000000000003", bookingId: BOOKING_IDS.cancelled, gateway: "RAZORPAY", gatewayOrderId: "order_mock_003", gatewayPaymentId: "pay_mock_003", amountPaise: 50000, currency: "INR", status: "PAID", paidAt: at(-1995), createdAt: at(-2000) },
  { id: "64000000-0000-4000-8000-000000000004", bookingId: BOOKING_IDS.tomorrow, gateway: "RAZORPAY", gatewayOrderId: "order_mock_004", gatewayPaymentId: null, amountPaise: 140000, currency: "INR", status: "FAILED", paidAt: null, createdAt: at(-30) },
];

const escrow: Schemas["EscrowHoldResponse"][] = [
  { id: "66000000-0000-4000-8000-000000000001", bookingId: BOOKING_IDS.completed, paymentOrderId: payments[0].id, amountPaise: 50000, discountPaise: 0, commissionPaise: 7500, specialistPayablePaise: 42500, refundedPaise: 0, status: "RELEASED", createdAt: at(-4290), releasedAt: at(-2800) },
  { id: "66000000-0000-4000-8000-000000000002", bookingId: BOOKING_IDS.inProgress, paymentOrderId: payments[1].id, amountPaise: 35000, discountPaise: 0, commissionPaise: 5250, specialistPayablePaise: 29750, refundedPaise: 0, status: "HELD", createdAt: at(-1595), releasedAt: null },
  { id: "66000000-0000-4000-8000-000000000003", bookingId: BOOKING_IDS.cancelled, paymentOrderId: payments[2].id, amountPaise: 50000, discountPaise: 0, commissionPaise: 7500, specialistPayablePaise: 42500, refundedPaise: 45000, status: "PARTIALLY_REFUNDED", createdAt: at(-1995), releasedAt: null },
];

const refunds: Refund[] = [
  { id: "67000000-0000-4000-8000-000000000001", bookingId: BOOKING_IDS.completed, paymentOrderId: payments[0].id, approvalId: SEEDED_REFUND_APPROVAL, amountPaise: 12000, reason: "Visit did not take place", status: "PENDING", gatewayRefundId: null, idempotencyKey: "seed-refund-1", createdAt: at(-600), processedAt: null },
  { id: "67000000-0000-4000-8000-000000000002", bookingId: BOOKING_IDS.cancelled, paymentOrderId: payments[2].id, approvalId: null, amountPaise: 45000, reason: "Customer cancelled", status: "PROCESSED", gatewayRefundId: "rfnd_mock_002", idempotencyKey: "seed-refund-2", createdAt: at(-1500), processedAt: at(-1450) },
  { id: "67000000-0000-4000-8000-000000000003", bookingId: BOOKING_IDS.cancelled, paymentOrderId: payments[2].id, approvalId: null, amountPaise: 5000, reason: "Convenience fee", status: "FAILED", gatewayRefundId: null, idempotencyKey: "seed-refund-3", createdAt: at(-1400), processedAt: null },
];

const payouts: Payout[] = [
  { id: "65000000-0000-4000-8000-000000000001", specialistId: SPEC.ravi, accountId: null, approvalId: null, amountPaise: 42500, status: "PAID", gatewayRef: "payout_mock_001", idempotencyKey: "seed-payout-1", failureReason: null, createdAt: at(-2700), processedAt: at(-2650) },
  { id: "65000000-0000-4000-8000-000000000002", specialistId: SPEC.sana, accountId: null, approvalId: null, amountPaise: 29750, status: "FAILED", gatewayRef: null, idempotencyKey: "seed-payout-2", failureReason: "Beneficiary bank rejected the transfer", createdAt: at(-300), processedAt: null },
];

const offers: Offer[] = [
  { id: "68000000-0000-4000-8000-000000000001", code: "WELCOME10", name: "Welcome 10%", discountType: "PERCENT", discountValue: 10, maxDiscountAmount: 100, minOrderAmount: 300, categoryId: null, subServiceId: null, audience: "NEW_USER", validFrom: "2026-11-01T00:00:00Z", validTo: "2027-03-31T23:59:59Z", totalLimit: 1000, perUserLimit: 1, status: "ACTIVE", redemptionCount: 42, createdByStaffId: "10000000-0000-4000-8000-000000000002", createdAt: "2026-10-30T10:00:00Z", updatedAt: "2026-10-30T10:00:00Z" },
  { id: "68000000-0000-4000-8000-000000000002", code: null, name: "Elder care weekday saver", discountType: "FLAT", discountValue: 50, maxDiscountAmount: null, minOrderAmount: 400, categoryId: 1, subServiceId: null, audience: "ALL", validFrom: "2026-12-01T00:00:00Z", validTo: "2027-01-31T23:59:59Z", totalLimit: null, perUserLimit: 4, status: "PAUSED", redemptionCount: 0, createdByStaffId: "10000000-0000-4000-8000-000000000002", createdAt: "2026-11-28T10:00:00Z", updatedAt: "2026-12-02T10:00:00Z" },
];

/** Feeds FAILED_PAYOUT into the needs-attention list. */
export function failedPayoutItems(): Schemas["NeedsAttentionItem"][] {
  return payouts
    .filter((item) => item.status === "FAILED")
    .map((item) => ({ type: "FAILED_PAYOUT", payoutId: item.id, specialistId: item.specialistId, createdAt: item.createdAt, summary: `Payout failed: ${item.failureReason ?? "unknown reason"}` }));
}

/** Applies an approval decision to the refund or payout it gates. */
export function onApprovalDecided(approvalId: string, approved: boolean) {
  const refund = refunds.find((item) => item.approvalId === approvalId);
  if (refund) {
    refund.status = approved ? "PROCESSED" : "REJECTED";
    refund.processedAt = at(0);
    if (approved) refund.gatewayRefundId = `rfnd_mock_${refund.id.slice(-4)}`;
  }
  const payout = payouts.find((item) => item.approvalId === approvalId);
  if (payout) {
    payout.status = approved ? "PAID" : "REJECTED";
    payout.processedAt = at(0);
    if (approved) payout.gatewayRef = `payout_mock_${payout.id.slice(-4)}`;
  }
}

const rupees = (paise: number) => `₹${(paise / 100).toFixed(2)}`;

function positivePaise(value: unknown, ctx: MockCtx) {
  if (typeof value !== "number" || !Number.isInteger(value) || value <= 0) {
    ctx.fail(422, "VALIDATION_FAILED", "Unprocessable", "amountPaise must be a positive integer");
  }
  return value;
}

function text(input: Record<string, unknown>, field: string, ctx: MockCtx, max = 500) {
  const value = typeof input[field] === "string" ? (input[field] as string).trim() : "";
  if (!value || value.length > max) ctx.fail(422, "VALIDATION_FAILED", "Unprocessable", `${field} is required (max ${max} characters)`);
  return value;
}

const OFFER_VALUE_FIELDS = ["discountType", "discountValue", "maxDiscountAmount", "minOrderAmount", "categoryId", "subServiceId", "audience", "validFrom", "validTo", "totalLimit", "perUserLimit"] as const;

function validateOffer(offer: Offer, ctx: MockCtx) {
  if (!offer.name?.trim()) ctx.fail(422, "VALIDATION_FAILED", "Unprocessable", "name is required");
  if (offer.discountType !== "PERCENT" && offer.discountType !== "FLAT") ctx.fail(422, "VALIDATION_FAILED", "Unprocessable", "discountType must be PERCENT or FLAT");
  if (!(offer.discountValue > 0)) ctx.fail(422, "VALIDATION_FAILED", "Unprocessable", "discountValue must be above zero");
  if (offer.discountType === "PERCENT" && offer.discountValue > 100) ctx.fail(422, "VALIDATION_FAILED", "Unprocessable", "A percent discount cannot exceed 100");
  if (!(Date.parse(offer.validTo) > Date.parse(offer.validFrom))) ctx.fail(422, "VALIDATION_FAILED", "Unprocessable", "validTo must be after validFrom");
  if (offer.code && offers.some((item) => item.id !== offer.id && item.code?.toLowerCase() === offer.code!.toLowerCase())) {
    ctx.fail(409, "OFFER_CODE_TAKEN", "Conflict", "Another offer already uses this code");
  }
}

/** Returns undefined when the route is not a phase 4 route. */
export function moneyRequest(method: string, url: URL, input: Record<string, unknown>, token: string | undefined, ctx: MoneyCtx): unknown {
  const path = url.pathname;
  const params = url.searchParams;
  const byStatus = <T extends { status: string }>(items: T[]) =>
    items.filter((item) => !params.get("status") || item.status === params.get("status"));
  const newestFirst = <T extends { createdAt: string }>(items: T[]) => [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  if (method === "GET" && path === "/finance/payments") {
    ctx.requirePermission(token, "finance:view");
    const items = byStatus(payments).filter((item) => {
      if (params.get("bookingId") && item.bookingId !== params.get("bookingId")) return false;
      if (params.get("from") && item.createdAt < params.get("from")!) return false;
      if (params.get("to") && item.createdAt > params.get("to")!) return false;
      return true;
    });
    return ctx.paginate(newestFirst(items), params);
  }

  if (method === "GET" && path === "/finance/escrow") {
    ctx.requirePermission(token, "finance:view");
    return ctx.paginate(newestFirst(byStatus(escrow)), params);
  }

  if (method === "GET" && path === "/finance/reconciliation") {
    ctx.requirePermission(token, "finance:view");
    const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
    const escrowHeld = sum(escrow.filter((item) => item.status === "HELD" || item.status === "PARTIALLY_REFUNDED").map((item) => item.amountPaise - item.refundedPaise));
    const mismatches: Schemas["ReconciliationMismatch"][] = [
      { type: "LEDGER_ESCROW_DRIFT", entityType: "escrow_hold", entityId: escrow[2].id, detail: "Ledger balance is ₹50.00 lower than open escrow holds" },
      { type: "PAYMENT_WITHOUT_ESCROW", entityType: "payment_order", entityId: payments[3].id, detail: "Gateway order has no escrow hold (payment FAILED; verify no capture)" },
    ];
    return {
      from: params.get("from"), to: params.get("to"),
      paymentsCollectedPaise: sum(payments.filter((item) => item.status === "PAID").map((item) => item.amountPaise)),
      refundsProcessedPaise: sum(refunds.filter((item) => item.status === "PROCESSED").map((item) => item.amountPaise)),
      escrowHeldPaise: escrowHeld,
      ledgerEscrowBalancePaise: escrowHeld - 5000,
      payoutsPaidPaise: sum(payouts.filter((item) => item.status === "PAID").map((item) => item.amountPaise)),
      reconciles: mismatches.length === 0,
      mismatches,
    } satisfies Schemas["ReconciliationResponse"];
  }

  if (method === "GET" && path === "/refunds") {
    ctx.requirePermission(token, "finance:view");
    const items = byStatus(refunds).filter((item) => !params.get("bookingId") || item.bookingId === params.get("bookingId"));
    return ctx.paginate(newestFirst(items), params);
  }

  if (method === "GET" && path === "/payouts") {
    ctx.requirePermission(token, "finance:view");
    const items = byStatus(payouts).filter((item) => !params.get("specialistId") || item.specialistId === params.get("specialistId"));
    return ctx.paginate(newestFirst(items), params);
  }

  if (method === "POST" && path === "/refunds") {
    const actor = ctx.requirePermission(token, "refund:request");
    const key = typeof input.idempotencyKey === "string" && input.idempotencyKey ? input.idempotencyKey : nextId("idem");
    const existing = refunds.find((item) => item.idempotencyKey === key);
    if (existing) return existing; // A repeated submit returns the first refund, never a second one.
    const bookingId = String(input.bookingId ?? "");
    const booking = findBookingById(bookingId);
    if (!booking) ctx.fail(422, "UNKNOWN_BOOKING", "Unprocessable", "No booking has this ID");
    const amountPaise = positivePaise(input.amountPaise, ctx);
    const reason = text(input, "reason", ctx);
    const paid = booking.amountPayablePaise ?? 0;
    const committed = refunds.filter((item) => item.bookingId === bookingId && item.status !== "REJECTED" && item.status !== "FAILED").reduce((total, item) => total + item.amountPaise, 0);
    if (amountPaise + committed > paid) ctx.fail(422, "REFUND_EXCEEDS_PAID", "Unprocessable", `Refunds can return at most what the client paid (${rupees(paid - committed)} left)`);
    const refund: Refund = {
      id: nextId("67000000"), bookingId, paymentOrderId: payments.find((item) => item.bookingId === bookingId)?.id ?? null,
      approvalId: null, amountPaise, reason, status: "PENDING", gatewayRefundId: null, idempotencyKey: key, createdAt: at(0), processedAt: null,
    };
    refund.approvalId = ctx.createApproval(actor, "REFUND", `Refund ${rupees(amountPaise)} for booking ${bookingId.slice(-8)}`, reason, { bookingId, refundId: refund.id });
    refunds.push(refund);
    return refund;
  }

  if (method === "POST" && path === "/payouts") {
    const actor = ctx.requirePermission(token, "payout:request");
    const key = typeof input.idempotencyKey === "string" && input.idempotencyKey ? input.idempotencyKey : nextId("idem");
    const existing = payouts.find((item) => item.idempotencyKey === key);
    if (existing) return existing;
    const specialistId = String(input.specialistId ?? "");
    if (!ctx.specialistStatus(specialistId)) ctx.fail(422, "UNKNOWN_SPECIALIST", "Unprocessable", "No specialist has this ID");
    const amountPaise = positivePaise(input.amountPaise, ctx);
    const reason = text(input, "reason", ctx);
    const payout: Payout = {
      id: nextId("65000000"), specialistId, accountId: null, approvalId: null, amountPaise, status: "PENDING",
      gatewayRef: null, idempotencyKey: key, failureReason: null, createdAt: at(0), processedAt: null,
    };
    payout.approvalId = ctx.createApproval(actor, "PAYOUT", `Payout ${rupees(amountPaise)} to specialist ${specialistId.slice(-8)}`, reason, { specialistId, payoutId: payout.id });
    payouts.push(payout);
    return payout;
  }

  const retry = path.match(/^\/(refunds|payouts)\/([^/]+)\/retry$/);
  if (method === "POST" && retry) {
    const isRefund = retry[1] === "refunds";
    const actor = ctx.requirePermission(token, isRefund ? "refund:approve" : "payout:approve");
    const item = (isRefund ? refunds : payouts).find((entry) => entry.id === retry[2]);
    if (!item) ctx.fail(404, "NOT_FOUND", isRefund ? "Refund not found" : "Payout not found");
    if (item.status !== "FAILED") ctx.fail(409, "NOT_RETRYABLE", "Conflict", `Only failed ${retry[1]} can be retried; this one is ${item.status}`);
    item.status = isRefund ? "PROCESSED" : "PAID";
    item.processedAt = at(0);
    ctx.writeAudit(actor, isRefund ? "refund" : "payout", item.id, `${isRefund ? "refund" : "payout"}.retry`, "FAILED", item.status, `Retried with idempotency key ${item.idempotencyKey}`);
    return item;
  }

  const offerMatch = path.match(/^\/offers\/([^/]+)$/);
  if (method === "GET" && path === "/offers") {
    ctx.requirePermission(token, "offer:view");
    return ctx.paginate(newestFirst(byStatus(offers)), params);
  }

  if (method === "GET" && offerMatch) {
    ctx.requirePermission(token, "offer:view");
    const offer = offers.find((item) => item.id === offerMatch[1]);
    if (!offer) ctx.fail(404, "NOT_FOUND", "Offer not found");
    return offer;
  }

  if (method === "POST" && path === "/offers") {
    const actor = ctx.requirePermission(token, "offer:manage");
    const code = typeof input.code === "string" && input.code.trim() ? input.code.trim().toUpperCase() : null;
    const offer: Offer = {
      id: nextId("68000000"), code, name: String(input.name ?? "").trim(),
      discountType: String(input.discountType ?? ""), discountValue: Number(input.discountValue),
      maxDiscountAmount: input.maxDiscountAmount == null ? null : Number(input.maxDiscountAmount),
      minOrderAmount: input.minOrderAmount == null ? 0 : Number(input.minOrderAmount),
      categoryId: input.categoryId == null ? null : Number(input.categoryId),
      subServiceId: input.subServiceId == null ? null : Number(input.subServiceId),
      audience: input.audience === "NEW_USER" ? "NEW_USER" : "ALL",
      validFrom: String(input.validFrom ?? ""), validTo: String(input.validTo ?? ""),
      totalLimit: input.totalLimit == null ? null : Number(input.totalLimit),
      perUserLimit: input.perUserLimit == null ? null : Number(input.perUserLimit),
      status: "ACTIVE", redemptionCount: 0, createdByStaffId: actor.id, createdAt: at(0), updatedAt: at(0),
    };
    validateOffer(offer, ctx);
    offers.push(offer);
    ctx.writeAudit(actor, "offer", offer.id, "offer.create", null, "ACTIVE", offer.name);
    return offer;
  }

  if (method === "PATCH" && offerMatch) {
    const actor = ctx.requirePermission(token, "offer:manage");
    const offer = offers.find((item) => item.id === offerMatch[1]);
    if (!offer) ctx.fail(404, "NOT_FOUND", "Offer not found");
    const changesValue = OFFER_VALUE_FIELDS.some((field) => field in input && input[field] !== offer[field]);
    if (changesValue && offer.redemptionCount > 0) {
      ctx.fail(409, "OFFER_REDEEMED_IMMUTABLE", "Conflict", "This offer has redemptions; pause it and create a new one");
    }
    const before = offer.status;
    const next: Offer = { ...offer, ...(input as Partial<Offer>), id: offer.id, code: offer.code, redemptionCount: offer.redemptionCount, updatedAt: at(0) };
    if (next.status !== "ACTIVE" && next.status !== "PAUSED") ctx.fail(422, "VALIDATION_FAILED", "Unprocessable", "status must be ACTIVE or PAUSED");
    validateOffer(next, ctx);
    Object.assign(offer, next);
    ctx.writeAudit(actor, "offer", offer.id, before !== offer.status ? `offer.${offer.status.toLowerCase()}` : "offer.update", before, offer.status, null);
    return offer;
  }

  return undefined;
}
