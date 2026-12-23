import type { components } from "./schema";

export type StaffStatus = components["schemas"]["StaffResponse"]["status"];
export type InviteStatus = components["schemas"]["InviteSummary"]["status"];
export type ApprovalStatus = components["schemas"]["ApprovalResponse"]["status"];

export type PageQuery = {
  /** Zero-based page index. */
  page?: number;
  size?: number;
};

export type StaffQuery = PageQuery;

export type InviteQuery = PageQuery & { status?: InviteStatus };

export type ApprovalQuery = PageQuery & { status?: ApprovalStatus };

export type AuditQuery = PageQuery & {
  entityType?: string;
  action?: string;
  actorStaffId?: string;
  from?: string;
  to?: string;
};

export type QueueQuery = PageQuery & {
  categoryId?: number;
  tier?: number;
  claimedBy?: string;
};

type Schemas = components["schemas"];

export type BookingQuery = PageQuery & {
  status?: "SEARCHING" | "ASSIGNED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED" | "EXPIRED";
  categoryId?: number;
  customerId?: string;
  from?: string;
  to?: string;
};

export type UserQuery = PageQuery & {
  query?: string;
  status?: "REGISTERED" | "ACTIVE" | "SUSPENDED" | "DELETED";
};

export type IncidentQuery = PageQuery & {
  status?: Schemas["IncidentResponse"]["status"];
  severity?: Schemas["IncidentCreateRequest"]["severity"];
  bookingId?: string;
  specialistId?: string;
};

export type PaymentQuery = PageQuery & {
  status?: "CREATED" | "PAID" | "FAILED" | "EXPIRED";
  bookingId?: string;
  from?: string;
  to?: string;
};

export type EscrowQuery = PageQuery & { status?: "HELD" | "RELEASED" | "REFUNDED" | "PARTIALLY_REFUNDED" };

export type RefundQuery = PageQuery & {
  status?: "PENDING" | "PROCESSING" | "PROCESSED" | "REJECTED" | "FAILED";
  bookingId?: string;
};

export type PayoutQuery = PageQuery & {
  status?: "PENDING" | "APPROVED" | "PROCESSING" | "PAID" | "FAILED" | "REJECTED";
  specialistId?: string;
};

export type OfferQuery = PageQuery & { status?: "ACTIVE" | "PAUSED" };
