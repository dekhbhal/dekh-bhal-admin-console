export const PERMISSIONS = [
  "dashboard:view",
  "metrics:counts",
  "metrics:verification",
  "metrics:bookings",
  "metrics:money",
  "verification:view",
  "verification:decide",
  "specialist:view",
  "specialist:suspend",
  "specialist:suspend_request",
  "user:view",
  "user:manage",
  "booking:view",
  "booking:assign",
  "booking:manage",
  "finance:view",
  "refund:request",
  "refund:approve",
  "payout:request",
  "payout:approve",
  "catalog:view",
  "catalog:manage",
  "price:manage",
  "offer:view",
  "offer:manage",
  "staff:manage",
  "audit:view",
  "audit:view_own",
  "pii:reveal",
  // Proposed in contract v0.4; role mapping below is a default pending backend confirmation.
  "incident:view",
  "incident:log",
  "incident:suspend",
  "incident:manage",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export type NavItem = {
  href: string;
  label: string;
  /** Any one of these permissions opens the screen. */
  permissions: Permission[];
};

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Dashboard", permissions: ["dashboard:view"] },
  { href: "/verification", label: "Verification", permissions: ["verification:view"] },
  { href: "/specialists", label: "Specialists", permissions: ["specialist:view"] },
  { href: "/users", label: "Users", permissions: ["user:view"] },
  { href: "/bookings", label: "Bookings", permissions: ["booking:view"] },
  { href: "/incidents", label: "Incidents", permissions: ["incident:view"] },
  { href: "/finance", label: "Finance", permissions: ["finance:view"] },
  { href: "/catalog", label: "Catalog", permissions: ["catalog:view"] },
  { href: "/offers", label: "Offers", permissions: ["offer:view"] },
  { href: "/approvals", label: "Approvals", permissions: ["refund:approve", "payout:approve", "staff:manage", "specialist:suspend", "refund:request", "payout:request"] },
  { href: "/staff", label: "Staff & roles", permissions: ["staff:manage"] },
  { href: "/audit", label: "Audit log", permissions: ["audit:view", "audit:view_own"] },
];

export function hasPermission(granted: readonly Permission[], required: Permission) {
  return granted.includes(required);
}

export function hasAnyPermission(granted: readonly Permission[], required: readonly Permission[]) {
  return required.some((permission) => granted.includes(permission));
}

export function visibleNav(granted: readonly Permission[]) {
  return NAV_ITEMS.filter((item) => hasAnyPermission(granted, item.permissions));
}

// Super Admin holds every permission by definition.
export const ALL_PERMISSIONS: Permission[] = [...PERMISSIONS];

/**
 * Role bundles mirror the backend seed data. They exist for the local mock and
 * for tests; authorization always checks the permission list from /me.
 */
const BASE_ROLES = {
  OPS_MANAGER: {
    label: "Ops Manager",
    permissions: [
      "dashboard:view", "metrics:counts", "metrics:verification", "metrics:bookings", "metrics:money",
      "verification:view", "verification:decide",
      "specialist:view", "specialist:suspend",
      "user:view", "user:manage",
      "booking:view", "booking:assign", "booking:manage",
      "finance:view", "refund:request", "payout:request",
      "catalog:view", "catalog:manage", "price:manage",
      "offer:view", "offer:manage",
      "audit:view", "pii:reveal",
      "incident:view", "incident:log", "incident:suspend", "incident:manage",
    ],
  },
  VERIFIER: {
    label: "Verifier",
    permissions: [
      "dashboard:view", "metrics:verification",
      "verification:view", "verification:decide",
      "specialist:view",
      "audit:view_own", "pii:reveal",
    ],
  },
  SUPPORT: {
    label: "Support",
    permissions: [
      "dashboard:view", "metrics:bookings",
      "specialist:view", "specialist:suspend_request",
      "user:view",
      "booking:view", "booking:assign", "booking:manage",
      "refund:request",
      "catalog:view", "offer:view",
      "audit:view_own",
      "incident:view", "incident:log",
    ],
  },
  FINANCE: {
    label: "Finance",
    permissions: [
      "dashboard:view", "metrics:money",
      "booking:view",
      "finance:view", "refund:approve", "payout:approve",
      "catalog:view", "offer:view",
      "audit:view_own",
    ],
  },
  VIEWER: {
    label: "Viewer",
    permissions: ["dashboard:view", "metrics:counts"],
  },
} satisfies Record<string, { label: string; permissions: Permission[] }>;

export type RoleName = "SUPER_ADMIN" | keyof typeof BASE_ROLES;

export const ROLE_PRESETS: Record<RoleName, { label: string; permissions: Permission[] }> = {
  SUPER_ADMIN: { label: "Super Admin", permissions: ALL_PERMISSIONS },
  ...BASE_ROLES,
};

export const PUBLIC_PATHS = ["/login", "/mfa", "/accept-invite"];

/** Opaque staff session token. Never readable by browser JavaScript. */
export const SESSION_COOKIE = "admin_session";
/** Short-lived single-purpose MFA challenge token. */
export const MFA_COOKIE = "admin_mfa";
