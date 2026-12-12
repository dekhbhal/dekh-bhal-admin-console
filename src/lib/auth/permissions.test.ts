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
  components: { schemas: { Permission: { enum: string[] } } };
};

function contractPermissions() {
  const contract = JSON.parse(
    readFileSync(new URL("../../../contracts/openapi-admin.json", import.meta.url), "utf8"),
  ) as Contract;
  return contract.components.schemas.Permission.enum;
}

describe("permission model", () => {
  it("matches the contract permission enum exactly", () => {
    expect([...PERMISSIONS].sort()).toEqual([...contractPermissions()].sort());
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

  it("shows the approvals screen only to second-person roles", () => {
    expect(hasAnyPermission(ROLE_PRESETS.OPS_MANAGER.permissions, ["refund:approve", "payout:approve", "staff:manage"])).toBe(false);
    expect(hasAnyPermission(ROLE_PRESETS.FINANCE.permissions, ["refund:approve", "payout:approve", "staff:manage"])).toBe(true);
  });
});
