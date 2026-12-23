import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ALL_PERMISSIONS,
  NAV_ITEMS,
  PERMISSIONS,
  ROLE_PRESETS,
  hasAnyPermission,
  hasPermission,
  visibleNav,
} from "./permissions";

type Contract = {
  paths: Record<string, Record<string, { "x-required-permission"?: string }>>;
};

/** Every permission the contract names in x-required-permission annotations. */
function contractPermissions() {
  const contract = JSON.parse(
    readFileSync(new URL("../../../contracts/openapi-admin.json", import.meta.url), "utf8"),
  ) as Contract;
  const found = new Set<string>();
  for (const operations of Object.values(contract.paths)) {
    for (const operation of Object.values(operations)) {
      const annotation = operation["x-required-permission"];
      if (!annotation) continue;
      for (const part of annotation.split(" or ")) found.add(part.trim());
    }
  }
  return found;
}

describe("permission model", () => {
  it("knows every permission the contract requires", () => {
    for (const permission of contractPermissions()) {
      expect(ALL_PERMISSIONS, `contract requires ${permission}`).toContain(permission);
    }
  });

  it("keeps every role and navigation permission in the known permission set", () => {
    for (const item of NAV_ITEMS) {
      for (const permission of item.permissions) {
        expect(ALL_PERMISSIONS, `${item.href} uses ${permission}`).toContain(permission);
      }
    }
    for (const [code, role] of Object.entries(ROLE_PRESETS)) {
      for (const permission of role.permissions) {
        expect(ALL_PERMISSIONS, `${code} uses ${permission}`).toContain(permission);
      }
    }
  });

  it("gives Super Admin every permission and every screen", () => {
    expect(ROLE_PRESETS.SUPER_ADMIN.permissions).toEqual(expect.arrayContaining(ALL_PERMISSIONS));
    expect(visibleNav(ROLE_PRESETS.SUPER_ADMIN.permissions)).toHaveLength(NAV_ITEMS.length);
  });

  it("restricts a Viewer to the dashboard and counts", () => {
    expect(visibleNav(ROLE_PRESETS.VIEWER.permissions).map((item) => item.href)).toEqual(["/"]);
    expect(hasPermission(ROLE_PRESETS.VIEWER.permissions, "metrics:counts")).toBe(true);
    expect(hasPermission(ROLE_PRESETS.VIEWER.permissions, "verification:view")).toBe(false);
  });

  it("keeps Finance out of staff, verification and bookings management", () => {
    const finance = ROLE_PRESETS.FINANCE.permissions;
    const labels = visibleNav(finance).map((item) => item.label);
    expect(labels).not.toContain("Staff & roles");
    expect(labels).not.toContain("Verification");
    expect(labels).toContain("Audit log");
    expect(hasAnyPermission(finance, ["refund:approve", "payout:approve"])).toBe(true);
  });

  it("lets Support open approvals to track its own refund requests, but not decide", () => {
    const decide = ["refund:approve", "payout:approve", "staff:manage", "specialist:suspend"] as const;
    expect(hasAnyPermission(ROLE_PRESETS.OPS_MANAGER.permissions, decide)).toBe(true);
    expect(hasAnyPermission(ROLE_PRESETS.FINANCE.permissions, decide)).toBe(true);
    expect(hasAnyPermission(ROLE_PRESETS.SUPPORT.permissions, decide)).toBe(false);
    expect(visibleNav(ROLE_PRESETS.SUPPORT.permissions).map((item) => item.label)).toContain("Approvals");
    expect(visibleNav(ROLE_PRESETS.VIEWER.permissions).map((item) => item.label)).not.toContain("Approvals");
    expect([...PERMISSIONS]).toContain("specialist:suspend_request");
  });
});
