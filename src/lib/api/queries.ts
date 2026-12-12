import type { components } from "./schema";

export type StaffStatus = components["schemas"]["StaffUser"]["status"];
export type InviteStatus = components["schemas"]["Invite"]["status"];
export type ApprovalStatus = components["schemas"]["ApprovalRequest"]["status"];
export type ApprovalType = components["schemas"]["ApprovalRequest"]["type"];

export type PageQuery = {
  /** Zero-based page index. */
  page?: number;
  size?: number;
  /** field,asc|desc */
  sort?: string;
};

export type StaffQuery = PageQuery & {
  q?: string;
  status?: StaffStatus;
  roleId?: string;
};

export type InviteQuery = PageQuery & { status?: InviteStatus };

export type ApprovalQuery = PageQuery & { status?: ApprovalStatus; type?: ApprovalType };

export type AuditQuery = PageQuery & {
  actorId?: string;
  entityType?: string;
  entityId?: string;
  action?: string;
  from?: string;
  to?: string;
};
