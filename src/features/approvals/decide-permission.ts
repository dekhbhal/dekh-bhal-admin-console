import type { Permission } from "@/lib/auth/permissions";
import type { components } from "@/lib/api/schema";

export type ApprovalRequest = components["schemas"]["ApprovalResponse"];

/** Permission that decides each approval type. Mirrors the backend rule. */
export const APPROVAL_DECIDE_PERMISSION: Record<ApprovalRequest["type"], Permission> = {
  SUPER_ADMIN_GRANT: "staff:manage",
  SPECIALIST_SUSPENSION: "specialist:suspend",
  REFUND: "refund:approve",
  PAYOUT: "payout:approve",
};

export const APPROVAL_DECIDE_PERMISSIONS: Permission[] = [
  "refund:approve",
  "payout:approve",
  "staff:manage",
  "specialist:suspend",
];

/** Who can open /approvals: deciders, plus requesters who track their own money requests. */
export const APPROVAL_VIEW_PERMISSIONS: Permission[] = [...APPROVAL_DECIDE_PERMISSIONS, "refund:request", "payout:request"];
