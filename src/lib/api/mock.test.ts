import { describe, expect, it } from "vitest";
import { isApiProblem } from "./problem";
import { mockRequest } from "./mock";
import type { components } from "./schema";

type Schemas = components["schemas"];
const PASSWORD = "preview-pass-123";

async function signIn(email: string) {
  const challenge = await mockRequest<Schemas["MfaChallenge"]>("POST", "/auth/login", {
    email,
    password: PASSWORD,
  });
  expect(challenge.mfaEnrollmentRequired).toBe(false);
  const session = await mockRequest<Schemas["Session"]>("POST", "/auth/mfa", {
    mfaToken: challenge.mfaToken,
    code: "123456",
  });
  return session.sessionToken;
}

describe("local mock API", () => {
  it("lists staff for a Super Admin with contract paging", async () => {
    const token = await signIn("sa@dekhbhal.test");
    const page = await mockRequest<Schemas["StaffUserPage"]>("GET", "/staff?page=0&size=3&q=dekhbhal", undefined, token);
    expect(page.items).toHaveLength(3);
    expect(page.totalItems).toBeGreaterThan(3);
    expect(page.page).toBe(0);
    expect(page.size).toBe(3);
    expect(page.totalPages).toBe(Math.ceil(page.totalItems / 3));
  });

  it("rejects staff reads for a Viewer", async () => {
    const token = await signIn("view@dekhbhal.test");
    await expect(mockRequest("GET", "/staff", undefined, token)).rejects.toSatisfy(
      (error: unknown) => isApiProblem(error, 403),
    );
  });

  it("blocks self-approval and lets Finance approve a refund", async () => {
    const ops = await signIn("ops@dekhbhal.test");
    await expect(
      mockRequest("POST", "/approvals/30000000-0000-4000-8000-000000000001/approve", {}, ops),
    ).rejects.toSatisfy((error: unknown) => isApiProblem(error, 409));

    const finance = await signIn("fin@dekhbhal.test");
    const approved = await mockRequest<Schemas["ApprovalRequest"]>(
      "POST",
      "/approvals/30000000-0000-4000-8000-000000000002/approve",
      { note: "Checked against the booking" },
      finance,
    );
    expect(approved.status).toBe("APPROVED");
    expect(approved.decidedBy?.name).toBe("Farah Khan");
  });

  it("returns a 202 approval instead of granting Super Admin directly", async () => {
    const token = await signIn("sa@dekhbhal.test");
    const result = await mockRequest<Schemas["StaffUser"] | Schemas["ApprovalRequest"]>(
      "PUT",
      "/staff/10000000-0000-4000-8000-000000000003/roles",
      {
        assignments: [{ roleId: "00000000-0000-4000-8000-000000000001" }],
        reason: "Cover for leave",
      },
      token,
    );
    expect("type" in result && result.type).toBe("SUPER_ADMIN_GRANT");
    expect("status" in result && result.status).toBe("PENDING");
  });

  it("limits audit:view_own callers to their own actions", async () => {
    const token = await signIn("sup@dekhbhal.test");
    const page = await mockRequest<Schemas["AuditRecordPage"]>("GET", "/audit?entityType=staff", undefined, token);
    expect(page.items.every((record) => record.actor.name === "Sam Patel")).toBe(true);
  });

  it("accepts an invite, then enrols MFA and returns recovery codes once", async () => {
    const challenge = await mockRequest<Schemas["MfaChallenge"]>("POST", "/auth/accept-invite", {
      inviteToken: "preview-invite-token",
      password: "password-1234",
    });
    expect(challenge.mfaEnrollmentRequired).toBe(true);

    const enrollment = await mockRequest<Schemas["MfaEnrollment"]>("POST", "/auth/mfa/enroll", {
      mfaToken: challenge.mfaToken,
    });
    expect(enrollment.secret).toHaveLength(16);
    expect(enrollment.otpauthUri).toContain("otpauth://totp/");

    const session = await mockRequest<Schemas["SessionWithRecovery"]>("POST", "/auth/mfa/confirm", {
      mfaToken: challenge.mfaToken,
      code: "123456",
    });
    expect(session.recoveryCodes).toHaveLength(10);
    expect(session.sessionToken).toBeTruthy();
  });
});
