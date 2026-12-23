import type { Permission } from "@/lib/auth/permissions";
import type { components } from "./schema";

type Schemas = components["schemas"];
type Booking = Schemas["AdminBookingDetail"];
type Actor = { id: string };

/** Helpers owned by mock.ts, passed in to avoid a circular import. */
export type MockCtx = {
  fail(status: number, code: string, title: string, detail?: string): never;
  requirePermission(token: string | undefined, permission: Permission): Actor;
  can(actor: Actor, permission: Permission): boolean;
  writeAudit(actor: Actor, entityType: string, entityId: string, action: string, previousStatus: string | null, newStatus: string | null, reason?: string | null): void;
  paginate<T>(items: T[], params: URLSearchParams): { items: T[]; total: number; page: number; size: number };
  specialistStatus(id: string): string | undefined;
  /** Needs-attention items owned by other mock modules (failed payouts). */
  extraAttention(): Schemas["NeedsAttentionItem"][];
};

/**
 * Phase 3 contract-shaped fixtures: bookings, users, incidents, needs-attention, timeseries.
 * All synthetic; phone numbers use the reserved 98000 range.
 */

const minute = 60_000;
const at = (offsetMinutes: number) => new Date(Date.now() + offsetMinutes * minute).toISOString();

const USERS = {
  priya: "60000000-0000-4000-8000-000000000001",
  karan: "60000000-0000-4000-8000-000000000002",
  divya: "60000000-0000-4000-8000-000000000003",
};
const SPEC = {
  meera: "50000000-0000-4000-8000-000000000001",
  ravi: "50000000-0000-4000-8000-000000000002",
  sana: "50000000-0000-4000-8000-000000000003",
  leela: "50000000-0000-4000-8000-000000000005",
};
export const BOOKING_IDS = {
  nearStart: "40000000-0000-4000-8000-000000000001",
  otpOverdue: "40000000-0000-4000-8000-000000000002",
  inProgress: "40000000-0000-4000-8000-000000000003",
  completed: "40000000-0000-4000-8000-000000000004",
  cancelled: "40000000-0000-4000-8000-000000000005",
  tomorrow: "40000000-0000-4000-8000-000000000006",
  redispatch: "40000000-0000-4000-8000-000000000007",
};

type MockUser = {
  id: string; fullName: string; phone: string; email: string | null; status: string; roles: string[];
  createdAt: string; careRecipients: Schemas["CareRecipientResponse"][];
};

const users: MockUser[] = [
  {
    id: USERS.priya, fullName: "Priya Desai", phone: "+919800000101", email: "priya.desai@example.test", status: "ACTIVE",
    roles: ["CUSTOMER"], createdAt: "2026-09-02T08:00:00Z",
    careRecipients: [{
      id: "61000000-0000-4000-8000-000000000001", fullName: "Kamala Desai", dob: "1944-03-12", gender: "F",
      relationship: "MOTHER", categoryTag: "ELDER_CARE", medicalNotes: "Type 2 diabetes; insulin at 8am",
      allergies: "Penicillin", mobilityStatus: "WALKER", emergencyContactName: "Priya Desai", emergencyContactPhone: "+919800000101",
    }],
  },
  {
    id: USERS.karan, fullName: "Karan Malhotra", phone: "+919800000202", email: null, status: "ACTIVE",
    roles: ["CUSTOMER"], createdAt: "2026-10-15T08:00:00Z",
    careRecipients: [{
      id: "61000000-0000-4000-8000-000000000002", fullName: "Aarav Malhotra", dob: "2021-06-30", gender: "M",
      relationship: "SON", categoryTag: "CHILD_CARE", medicalNotes: null, allergies: "Peanuts",
      mobilityStatus: null, emergencyContactName: "Karan Malhotra", emergencyContactPhone: "+919800000202",
    }],
  },
  {
    id: USERS.divya, fullName: "Divya Pillai", phone: "+919800000303", email: "divya.p@example.test", status: "SUSPENDED",
    roles: ["CUSTOMER"], createdAt: "2026-11-20T08:00:00Z", careRecipients: [],
  },
];

function offer(specialistId: string, sequenceNo: number, status: Schemas["OfferTimelineItem"]["status"], offeredMin: number, respondedMin: number | null = null): Schemas["OfferTimelineItem"] {
  return {
    offerId: `41000000-0000-4000-8000-${String(sequenceNo).padStart(4, "0")}${specialistId.slice(-8)}`,
    specialistId, sequenceNo, status, distanceKm: 2.4 + sequenceNo,
    offeredAt: at(offeredMin), expiresAt: at(offeredMin + 5), respondedAt: respondedMin === null ? null : at(respondedMin),
  };
}

function booking(partial: Partial<Booking> & Pick<Booking, "bookingId" | "customerId" | "status" | "slotStartAt">): Booking {
  return {
    categoryId: 1, categoryCode: "ELDER_CARE", subServiceId: 11, subServiceCode: "COMPANIONSHIP",
    paymentStatus: "PAID", slotEndAt: new Date(new Date(partial.slotStartAt).getTime() + 60 * minute).toISOString(),
    addressLine: "12 Lake View Road, Indiranagar", pincode: "560038", contactName: "Priya Desai",
    contactPhone: "+919800000101", notes: "Gate code 4411. Mother prefers Kannada.", piiRevealed: false,
    pricePaise: 50000, listPricePaise: 50000, discountPaise: 0, amountPayablePaise: 50000, commissionPaise: 7500,
    currency: "INR", offerId: null, assignedSpecialistId: null, assignedAt: null, startedAt: null, completedAt: null,
    cancelledAt: null, cancelledBy: null, cancelReason: null, searchStartedAt: at(-30), searchDeadlineAt: at(30),
    createdAt: at(-40), offers: [], visitSession: null,
    ...partial,
  };
}

const bookings: Booking[] = [
  booking({
    bookingId: BOOKING_IDS.nearStart, customerId: USERS.priya, status: "SEARCHING", slotStartAt: at(90),
    offers: [offer(SPEC.meera, 1, "DECLINED", -20, -18), offer(SPEC.ravi, 2, "OFFERED", -2)],
  }),
  booking({
    bookingId: BOOKING_IDS.otpOverdue, customerId: USERS.priya, status: "ASSIGNED", slotStartAt: at(-25),
    assignedSpecialistId: SPEC.ravi, assignedAt: at(-600), createdAt: at(-900), searchStartedAt: at(-890), searchDeadlineAt: at(-600),
    offers: [offer(SPEC.ravi, 1, "ACCEPTED", -610, -600)],
    visitSession: { status: "PENDING", otpExpiresAt: at(5), otpAttempts: 3, checkinAt: null, checkoutAt: null, overrideByStaffId: null, overrideReason: null, overrideEvidence: null },
  }),
  booking({
    bookingId: BOOKING_IDS.inProgress, customerId: USERS.karan, status: "IN_PROGRESS", slotStartAt: at(-120),
    categoryId: 2, categoryCode: "CHILD_CARE", subServiceId: 21, subServiceCode: "BABYSITTING", contactName: "Karan Malhotra",
    contactPhone: "+919800000202", notes: "Allergic to peanuts.", assignedSpecialistId: SPEC.sana, assignedAt: at(-1500),
    startedAt: at(-118), createdAt: at(-1600), searchStartedAt: at(-1590), searchDeadlineAt: at(-1500),
    pricePaise: 35000, listPricePaise: 35000, amountPayablePaise: 35000, commissionPaise: 5250,
    offers: [offer(SPEC.sana, 1, "ACCEPTED", -1510, -1500)],
    visitSession: { status: "STARTED", otpExpiresAt: null, otpAttempts: 1, checkinAt: at(-118), checkoutAt: null, overrideByStaffId: null, overrideReason: null, overrideEvidence: null },
  }),
  booking({
    bookingId: BOOKING_IDS.completed, customerId: USERS.priya, status: "COMPLETED", slotStartAt: at(-2880),
    assignedSpecialistId: SPEC.ravi, assignedAt: at(-4000), startedAt: at(-2878), completedAt: at(-2818), createdAt: at(-4300),
    offers: [offer(SPEC.ravi, 1, "ACCEPTED", -4010, -4000)],
    visitSession: { status: "COMPLETED", otpExpiresAt: null, otpAttempts: 1, checkinAt: at(-2878), checkoutAt: at(-2818), overrideByStaffId: null, overrideReason: null, overrideEvidence: null },
  }),
  booking({
    bookingId: BOOKING_IDS.cancelled, customerId: USERS.karan, status: "CANCELLED", slotStartAt: at(-1440), paymentStatus: "REFUNDED",
    contactName: "Karan Malhotra", contactPhone: "+919800000202", cancelledAt: at(-1500), cancelledBy: "CUSTOMER",
    cancelReason: "Plans changed", createdAt: at(-2000),
    offers: [offer(SPEC.meera, 1, "WITHDRAWN", -1990)],
  }),
  booking({
    bookingId: BOOKING_IDS.tomorrow, customerId: USERS.priya, status: "SEARCHING", slotStartAt: at(1440),
    subServiceId: 12, subServiceCode: "PERSONAL_CARE", offers: [offer(SPEC.meera, 1, "EXPIRED", -25, -20)],
  }),
  booking({
    bookingId: BOOKING_IDS.redispatch, customerId: USERS.karan, status: "SEARCHING", slotStartAt: at(300),
    contactName: "Karan Malhotra", contactPhone: "+919800000202", offers: [offer(SPEC.meera, 1, "OFFERED", -3)],
  }),
];

type MockIncident = Omit<Schemas["IncidentResponse"], "followUps"> & { followUps: Schemas["IncidentFollowUpResponse"][] };
const incidents: MockIncident[] = [
  {
    id: "62000000-0000-4000-8000-000000000001", bookingId: BOOKING_IDS.completed, specialistId: SPEC.ravi, customerId: USERS.priya,
    category: "CONDUCT", severity: "HIGH", description: "Client reported the specialist left 20 minutes early without notice.",
    status: "INVESTIGATING", occurredAt: at(-2830), reportedByStaffId: "10000000-0000-4000-8000-000000000004",
    suspendedAt: null, closedAt: null, resolutionNotes: null, createdAt: at(-2700),
    followUps: [{ id: "63000000-0000-4000-8000-000000000001", authorStaffId: "10000000-0000-4000-8000-000000000002", note: "Called specialist; awaiting written statement.", statusAfter: "INVESTIGATING", createdAt: at(-2000) }],
  },
  {
    id: "62000000-0000-4000-8000-000000000002", bookingId: BOOKING_IDS.inProgress, specialistId: SPEC.sana, customerId: USERS.karan,
    category: "SAFETY", severity: "LOW", description: "Minor fall reported by child during play; no injury.",
    status: "OPEN", occurredAt: at(-60), reportedByStaffId: null, suspendedAt: null, closedAt: null, resolutionNotes: null,
    createdAt: at(-55), followUps: [],
  },
];

const maskPhone = (phone: string) => `${phone.slice(0, 3)} ••••• ${phone.slice(-3)}`;
const maskEmail = (email: string | null) => (email ? `${email[0]}•••@${email.split("@")[1]}` : null);
const MASK = "••••••";

function bookingView(item: Booking, reveal: boolean): Booking {
  if (reveal) return { ...item, piiRevealed: true };
  return {
    ...item, piiRevealed: false,
    contactPhone: item.contactPhone ? maskPhone(item.contactPhone) : null,
    notes: item.notes ? MASK : null,
  };
}

function recipientView(item: Schemas["CareRecipientResponse"], reveal: boolean): Schemas["CareRecipientResponse"] {
  if (reveal) return item;
  const hide = (value?: string | null) => (value ? MASK : null);
  return {
    ...item,
    dob: item.dob ? `${item.dob.slice(0, 4)}-••-••` : null,
    medicalNotes: hide(item.medicalNotes), allergies: hide(item.allergies), mobilityStatus: hide(item.mobilityStatus),
    emergencyContactPhone: item.emergencyContactPhone ? maskPhone(item.emergencyContactPhone) : null,
  };
}

function userSummary(user: MockUser): Schemas["UserSummary"] {
  return {
    id: user.id, fullName: user.fullName, phoneMasked: maskPhone(user.phone), emailMasked: maskEmail(user.email),
    status: user.status, roles: user.roles, createdAt: user.createdAt,
  };
}

export function findBookingById(id: string) {
  return bookings.find((entry) => entry.bookingId === id);
}

function needsAttention(ctx: MockCtx): Schemas["NeedsAttentionResponse"] {
  const now = Date.now();
  const items: Schemas["NeedsAttentionItem"][] = [];
  for (const item of bookings) {
    const start = new Date(item.slotStartAt).getTime();
    if (item.status === "SEARCHING" && start > now && start - now <= 120 * minute) {
      items.push({ type: "UNASSIGNED_NEAR_START", bookingId: item.bookingId, userId: item.customerId, slotStartAt: item.slotStartAt, dueAt: item.slotStartAt, createdAt: item.createdAt ?? item.slotStartAt, summary: `Unassigned ${item.subServiceCode ?? "booking"} starts within 2 hours` });
    }
    if (item.status === "ASSIGNED" && start < now && item.visitSession?.status === "PENDING") {
      items.push({ type: "START_OTP_OVERDUE", bookingId: item.bookingId, specialistId: item.assignedSpecialistId, slotStartAt: item.slotStartAt, createdAt: item.slotStartAt, summary: `Start OTP not entered ${Math.round((now - start) / minute)} minutes after slot start` });
    }
  }
  items.push(...ctx.extraAttention());
  items.push({ type: "LOW_RATING_REVIEW", bookingId: BOOKING_IDS.completed, specialistId: SPEC.ravi, rating: 2, createdAt: at(-2700), summary: "2-star review: left early" });
  return { items, thresholds: { unassignedNearStartMinutes: 120, startOtpGraceMinutes: 10, lowRatingMax: 2 } };
}

const dayMs = 24 * 60 * minute;
/** Deterministic synthetic daily volume so ranges and comparisons are stable. */
const dailyCreated = (day: number) => 18 + ((day * 37) % 17);

function windowFor(fromMs: number, toMs: number, granted: (p: Permission) => boolean): Schemas["MetricsWindow"] {
  let created = 0;
  for (let t = fromMs; t < toMs; t += dayMs) created += dailyCreated(Math.floor(t / dayMs));
  const completed = Math.round(created * 0.82);
  const cancelled = Math.round(created * 0.09);
  const bookingsOk = granted("metrics:bookings");
  const moneyOk = granted("metrics:money");
  const seed = Math.floor(fromMs / dayMs) % 7;
  return {
    bookingsCreated: bookingsOk ? created : null,
    bookingsCompleted: bookingsOk ? completed : null,
    bookingsByState: bookingsOk ? { SEARCHING: 3 + seed, ASSIGNED: 5, IN_PROGRESS: 2, COMPLETED: completed, CANCELLED: cancelled, EXPIRED: created - completed - cancelled - 10 - seed } : null,
    fillRate: bookingsOk ? 0.86 + seed / 100 : null,
    medianTimeToAssignSeconds: bookingsOk ? 240 + seed * 15 : null,
    p90TimeToAssignSeconds: bookingsOk ? 900 + seed * 40 : null,
    offersPerBooking: bookingsOk ? 1.6 + seed / 10 : null,
    grossBookingValuePaise: moneyOk ? completed * 48000 : null,
    platformEarningsPaise: moneyOk ? completed * 6200 : null,
    payoutsPaidPaise: moneyOk ? completed * 40000 : null,
    payoutsPendingPaise: moneyOk ? 120000 : null,
    payoutsFailedPaise: moneyOk ? 42500 : null,
    escrowHeldPaise: moneyOk ? 310000 : null,
    offerRedemptions: moneyOk ? Math.round(created * 0.2) : null,
    discountCostPaise: moneyOk ? Math.round(created * 0.2) * 5000 : null,
  };
}

function timeseries(params: URLSearchParams, granted: (p: Permission) => boolean, ctx: MockCtx): Schemas["MetricsTimeseries"] {
  const fromMs = Date.parse(params.get("from") ?? "");
  const toMs = Date.parse(params.get("to") ?? "");
  if (Number.isNaN(fromMs) || Number.isNaN(toMs) || toMs <= fromMs) ctx.fail(422, "INVALID_RANGE", "Unprocessable", "from and to must be date-times with from before to");
  if (toMs - fromMs > 366 * dayMs) ctx.fail(422, "INVALID_RANGE", "Unprocessable", "Range is limited to 366 days");
  const span = toMs - fromMs;
  const series: Schemas["MetricsBucket"][] = [];
  for (let t = fromMs; t < toMs; t += dayMs) {
    const created = dailyCreated(Math.floor(t / dayMs));
    const completed = Math.round(created * 0.82);
    series.push({
      bucketStart: new Date(t).toISOString(),
      bookingsCreated: granted("metrics:bookings") ? created : null,
      bookingsCompleted: granted("metrics:bookings") ? completed : null,
      grossBookingValuePaise: granted("metrics:money") ? completed * 48000 : null,
      platformEarningsPaise: granted("metrics:money") ? completed * 6200 : null,
    });
  }
  return {
    from: new Date(fromMs).toISOString(), to: new Date(toMs).toISOString(),
    previousFrom: new Date(fromMs - span).toISOString(), previousTo: new Date(fromMs).toISOString(),
    current: windowFor(fromMs, toMs, granted), previous: windowFor(fromMs - span, fromMs, granted), series,
    definitions: {
      fillRate: "Bookings assigned before search deadline / bookings created",
      medianTimeToAssignSeconds: "Median of assigned_at - search_started_at over assigned bookings",
      offersPerBooking: "Offers sent / bookings created",
    },
  };
}

function findBooking(id: string | undefined, ctx: MockCtx) {
  const item = bookings.find((entry) => entry.bookingId === id);
  if (!item) ctx.fail(404, "NOT_FOUND", "Booking not found");
  return item;
}

function requireReason(input: Record<string, unknown>, ctx: MockCtx, field = "reason") {
  const value = typeof input[field] === "string" ? (input[field] as string).trim() : "";
  if (!value) ctx.fail(422, "VALIDATION_FAILED", "Unprocessable", `${field} is required`);
  return value;
}

function withdrawLive(item: Booking) {
  for (const entry of item.offers) if (entry.status === "OFFERED") { entry.status = "WITHDRAWN"; entry.respondedAt = at(0); }
}

/** Returns undefined when the route is not a phase 3 route. */
export function opsRequest(method: string, url: URL, input: Record<string, unknown>, token: string | undefined, ctx: MockCtx): unknown {
  const path = url.pathname;
  const params = url.searchParams;
  const bookingMatch = path.match(/^\/bookings\/([^/]+)(?:\/([a-z-]+))?$/);
  const userMatch = path.match(/^\/users\/([^/]+)$/);
  const incidentMatch = path.match(/^\/incidents\/([^/]+)$/);

  if (method === "GET" && path === "/bookings") {
    ctx.requirePermission(token, "booking:view");
    const filtered = bookings.filter((item) => {
      if (params.get("status") && item.status !== params.get("status")) return false;
      if (params.get("categoryId") && String(item.categoryId) !== params.get("categoryId")) return false;
      if (params.get("customerId") && item.customerId !== params.get("customerId")) return false;
      if (params.get("from") && item.slotStartAt < params.get("from")!) return false;
      if (params.get("to") && item.slotStartAt > params.get("to")!) return false;
      return true;
    });
    filtered.sort((a, b) => b.slotStartAt.localeCompare(a.slotStartAt));
    return ctx.paginate(filtered.map((item) => bookingView(item, false)), params);
  }

  if (method === "GET" && bookingMatch && !bookingMatch[2]) {
    const actor = ctx.requirePermission(token, "booking:view");
    const item = findBooking(bookingMatch[1], ctx);
    const reveal = params.get("revealPii") === "true";
    if (reveal) {
      if (!ctx.can(actor, "pii:reveal")) ctx.fail(403, "FORBIDDEN", "Revealing personal data needs pii:reveal");
      ctx.writeAudit(actor, "booking", item.bookingId, "booking.pii.reveal", null, null, "Contact details revealed");
    }
    return bookingView(item, reveal);
  }

  if (method === "POST" && bookingMatch && bookingMatch[2]) {
    const action = bookingMatch[2];
    const permission: Permission = action === "assign" || action === "redispatch" ? "booking:assign" : "booking:manage";
    if (!["assign", "redispatch", "cancel", "close-visit"].includes(action)) return undefined;
    const actor = ctx.requirePermission(token, permission);
    const item = findBooking(bookingMatch[1], ctx);
    const reason = requireReason(input, ctx);
    const before = item.status;
    const stateConflict = () => ctx.fail(409, "INVALID_BOOKING_STATE", "Conflict", `This action is not allowed while the booking is ${item.status}`);

    if (action === "assign") {
      const specialistId = String(input.specialistId ?? "");
      if (item.status !== "SEARCHING") stateConflict();
      const status = ctx.specialistStatus(specialistId);
      if (!status) ctx.fail(422, "UNKNOWN_SPECIALIST", "Unprocessable", "No specialist has this ID");
      if (status !== "ELIGIBLE") ctx.fail(409, "SPECIALIST_NOT_ASSIGNABLE", "Conflict", `Specialist is ${status} and cannot take this booking`);
      withdrawLive(item);
      item.status = "ASSIGNED";
      item.assignedSpecialistId = specialistId;
      item.assignedAt = at(0);
      item.visitSession = { status: "PENDING", otpExpiresAt: null, otpAttempts: 0, checkinAt: null, checkoutAt: null, overrideByStaffId: null, overrideReason: null, overrideEvidence: null };
    } else if (action === "redispatch") {
      if (item.status !== "SEARCHING") stateConflict();
      withdrawLive(item);
      const next = item.offers.length + 1;
      item.offers.push(offer(next % 2 ? SPEC.leela : SPEC.meera, next, "OFFERED", 0));
      item.searchDeadlineAt = at(30);
    } else if (action === "cancel") {
      if (item.status !== "SEARCHING" && item.status !== "ASSIGNED") stateConflict();
      withdrawLive(item);
      item.status = "CANCELLED";
      item.cancelledAt = at(0);
      item.cancelledBy = "ADMIN";
      item.cancelReason = reason;
    } else {
      const stage = input.stage === "END" ? "END" : input.stage === "START" ? "START" : null;
      if (!stage) ctx.fail(422, "VALIDATION_FAILED", "Unprocessable", "stage must be START or END");
      const evidence = requireReason(input, ctx, "evidence");
      if (stage === "START" ? item.status !== "ASSIGNED" : item.status !== "IN_PROGRESS") stateConflict();
      item.status = stage === "START" ? "IN_PROGRESS" : "COMPLETED";
      if (stage === "START") item.startedAt = at(0); else item.completedAt = at(0);
      item.visitSession = {
        ...(item.visitSession ?? { otpAttempts: 0 }), status: stage === "START" ? "STARTED" : "CLOSED_BY_ADMIN",
        overrideByStaffId: actor.id, overrideReason: reason, overrideEvidence: evidence,
      };
    }
    ctx.writeAudit(actor, "booking", item.bookingId, `booking.${action}`, before, item.status, reason);
    return bookingView(item, false);
  }

  if (method === "GET" && path === "/users") {
    ctx.requirePermission(token, "user:view");
    const q = params.get("query")?.trim().toLowerCase();
    const filtered = users.filter((user) => {
      if (params.get("status") && user.status !== params.get("status")) return false;
      if (q && !user.fullName.toLowerCase().includes(q) && !user.phone.endsWith(q)) return false;
      return true;
    });
    return ctx.paginate(filtered.map(userSummary), params);
  }

  if (method === "GET" && userMatch) {
    const actor = ctx.requirePermission(token, "user:view");
    const user = users.find((entry) => entry.id === userMatch[1]);
    if (!user) ctx.fail(404, "NOT_FOUND", "User not found");
    const reveal = params.get("revealPii") === "true";
    if (reveal) {
      if (!ctx.can(actor, "pii:reveal")) ctx.fail(403, "FORBIDDEN", "Revealing personal data needs pii:reveal");
      ctx.writeAudit(actor, "user", user.id, "user.pii.reveal", null, null, "Care recipient details revealed");
    }
    const history = bookings
      .filter((item) => item.customerId === user.id)
      .sort((a, b) => b.slotStartAt.localeCompare(a.slotStartAt))
      .map((item) => ({
        bookingId: item.bookingId, status: item.status, slotStartAt: item.slotStartAt, categoryId: item.categoryId,
        listPricePaise: item.listPricePaise, amountPayablePaise: item.amountPayablePaise, paymentStatus: item.paymentStatus, createdAt: item.createdAt ?? item.slotStartAt,
      }));
    return {
      id: user.id, fullName: user.fullName, phone: reveal ? user.phone : maskPhone(user.phone),
      email: reveal ? user.email : maskEmail(user.email), status: user.status, roles: user.roles, createdAt: user.createdAt,
      piiRevealed: reveal, bookings: history, careRecipients: user.careRecipients.map((item) => recipientView(item, reveal)),
    } satisfies Schemas["AdminUserDetail"];
  }

  if (method === "GET" && path === "/needs-attention") {
    ctx.requirePermission(token, "dashboard:view");
    return needsAttention(ctx);
  }

  if (method === "GET" && path === "/metrics/timeseries") {
    const actor = ctx.requirePermission(token, "dashboard:view");
    return timeseries(params, (permission) => ctx.can(actor, permission), ctx);
  }

  if (method === "GET" && path === "/incidents") {
    ctx.requirePermission(token, "incident:view");
    const filtered = incidents.filter((item) => {
      for (const key of ["status", "severity", "bookingId", "specialistId"] as const) {
        if (params.get(key) && item[key] !== params.get(key)) return false;
      }
      return true;
    });
    filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return ctx.paginate(filtered, params);
  }

  if (method === "GET" && incidentMatch) {
    ctx.requirePermission(token, "incident:view");
    const item = incidents.find((entry) => entry.id === incidentMatch[1]);
    if (!item) ctx.fail(404, "NOT_FOUND", "Incident not found");
    return item;
  }

  return undefined;
}
