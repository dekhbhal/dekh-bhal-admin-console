import { describe, expect, it } from "vitest";
import { isApiProblem } from "./problem";
import { mockRequest } from "./mock";
import type { components } from "./schema";

type Schemas = components["schemas"];
const PASSWORD = "preview-pass-123";

async function signIn(email: string) {
  const challenge = await mockRequest<Schemas["LoginResponse"]>("POST", "/auth/login", {
    email,
    password: PASSWORD,
  });
  expect(challenge.mfaRequired).toBe(true);
  const session = await mockRequest<Schemas["MfaResponse"]>("POST", "/auth/mfa", {
    token: challenge.challengeToken,
    code: "123456",
  });
  return session.token;
}

describe("local mock API", () => {
  it("lists staff for a Super Admin with contract paging", async () => {
    const token = await signIn("sa@dekhbhal.test");
    const page = await mockRequest<Schemas["StaffPage"]>("GET", "/staff?page=0&size=3", undefined, token);
    expect(page.items).toHaveLength(3);
    expect(page.total).toBeGreaterThan(3);
    expect(page.page).toBe(0);
    expect(page.size).toBe(3);
  });

  it("rejects staff reads for a Viewer", async () => {
    const token = await signIn("view@dekhbhal.test");
    await expect(mockRequest("GET", "/staff", undefined, token)).rejects.toSatisfy(
      (error: unknown) => isApiProblem(error, 403),
    );
  });

  it("blocks self-approval with 422 and lets Finance approve a refund", async () => {
    const ops = await signIn("ops@dekhbhal.test");
    await expect(
      mockRequest(
        "POST",
        "/approvals/30000000-0000-4000-8000-000000000002/decision",
        { decision: "APPROVE" },
        ops,
      ),
    ).rejects.toSatisfy((error: unknown) => isApiProblem(error, 422));

    const finance = await signIn("fin@dekhbhal.test");
    const approved = await mockRequest<Schemas["ApprovalResponse"]>(
      "POST",
      "/approvals/30000000-0000-4000-8000-000000000002/decision",
      { decision: "APPROVE", note: "Checked against the booking" },
      finance,
    );
    expect(approved.status).toBe("APPROVED");
    expect(approved.decidedBy).toBe("10000000-0000-4000-8000-000000000005");
  });

  it("rejects self role changes and keeps the last Super Admin", async () => {
    const token = await signIn("sa@dekhbhal.test");
    await expect(
      mockRequest("PUT", "/staff/10000000-0000-4000-8000-000000000001/roles", { roleIds: ["00000000-0000-4000-8000-000000000006"] }, token),
    ).rejects.toSatisfy((error: unknown) => isApiProblem(error, 422));
  });

  it("limits audit:view_own callers to their own actions", async () => {
    const token = await signIn("sup@dekhbhal.test");
    const page = await mockRequest<Schemas["AuditPage"]>("GET", "/audit", undefined, token);
    expect(page.items.length).toBeGreaterThan(0);
    expect(page.items.every((record) => record.actorStaffId === "10000000-0000-4000-8000-000000000004")).toBe(true);
  });

  it("accepts an invite, returns enrollment material once, then signs in", async () => {
    const enrollment = await mockRequest<Schemas["AcceptInviteResponse"]>("POST", "/auth/accept-invite", {
      token: "preview-invite-token",
      password: "password-1234",
    });
    expect(enrollment.totpSecret).toBeTruthy();
    expect(enrollment.otpauthUri).toContain("otpauth://totp/");
    expect(enrollment.recoveryCodes).toHaveLength(10);

    const challenge = await mockRequest<Schemas["LoginResponse"]>("POST", "/auth/login", {
      email: "invitee@dekhbhal.test",
      password: "password-1234",
    });
    const session = await mockRequest<Schemas["MfaResponse"]>("POST", "/auth/mfa", {
      token: challenge.challengeToken,
      code: enrollment.recoveryCodes[0],
    });
    expect(session.me.email).toBe("invitee@dekhbhal.test");
  });
});

describe("phase 2 mock API", () => {
  const MEERA = "50000000-0000-4000-8000-000000000001";
  const RAVI = "50000000-0000-4000-8000-000000000002";

  it("queues pending cases oldest first", async () => {
    const token = await signIn("ver@dekhbhal.test");
    const page = await mockRequest<Schemas["QueuePage"]>("GET", "/verification/queue?size=50", undefined, token);
    expect(page.items.length).toBeGreaterThanOrEqual(3);
    const stamps = page.items.map((item) => item.oldestPendingAt);
    expect(stamps).toEqual([...stamps].sort());
    expect(page.items.every((item) => item.pendingCount >= 1)).toBe(true);
  });

  it("claims a case, blocks a second claim, and rejects stale or reason-less decisions", async () => {
    const ver = await signIn("ver@dekhbhal.test");
    const claim = await mockRequest<Schemas["ClaimResponse"]>(
      "POST",
      `/verification/cases/${MEERA}/claim`,
      {},
      ver,
    );
    expect(claim.claimedBy).toBe("10000000-0000-4000-8000-000000000003");

    const ops = await signIn("ops@dekhbhal.test");
    await expect(
      mockRequest("POST", `/verification/cases/${MEERA}/claim`, {}, ops),
    ).rejects.toSatisfy((error: unknown) => isApiProblem(error, 409));

    const kase = await mockRequest<Schemas["CaseResponse"]>("GET", `/verification/cases/${MEERA}`, undefined, ver);
    const doc = kase.documents.find((item) => item.status === "PENDING")!;
    await expect(
      mockRequest("POST", `/verification/documents/${doc.id}/decision`, { decision: "APPROVE", version: doc.version + 9 }, ver),
    ).rejects.toSatisfy((error: unknown) => isApiProblem(error, 409));
    await expect(
      mockRequest("POST", `/verification/documents/${doc.id}/decision`, { decision: "REJECT", version: doc.version }, ver),
    ).rejects.toSatisfy((error: unknown) => isApiProblem(error, 422));

    await mockRequest("POST", `/verification/documents/${doc.id}/decision`, {
      decision: "REJECT",
      reasonCode: "BLURRED",
      note: "Unreadable photo",
      version: doc.version,
    }, ver);
    const after = await mockRequest<Schemas["CaseResponse"]>("GET", `/verification/cases/${MEERA}`, undefined, ver);
    const decided = after.documents.find((item) => item.id === doc.id)!;
    expect(decided.status).toBe("REJECTED");
    expect(decided.version).toBe(doc.version + 1);
    expect(decided.rejectionReasonCode).toBe("BLURRED");
  });

  it("suspends only with a reason and reflects it in the case", async () => {
    const token = await signIn("sa@dekhbhal.test");
    await expect(
      mockRequest("POST", `/verification/specialists/${RAVI}/suspend`, { reason: "" }, token),
    ).rejects.toSatisfy((error: unknown) => isApiProblem(error, 422));
    await mockRequest("POST", `/verification/specialists/${RAVI}/suspend`, { reason: "Safeguarding investigation" }, token);
    const kase = await mockRequest<Schemas["CaseResponse"]>("GET", `/verification/cases/${RAVI}`, undefined, token);
    expect(kase.onboardingStatus).toBe("SUSPENDED");
    await mockRequest("POST", `/verification/specialists/${RAVI}/reinstate`, { reason: "Investigation closed" }, token);
    const restored = await mockRequest<Schemas["CaseResponse"]>("GET", `/verification/cases/${RAVI}`, undefined, token);
    expect(restored.onboardingStatus).toBe("IN_REVIEW");
  });

  it("filters metrics by the caller's metrics permissions", async () => {
    const viewer = await signIn("view@dekhbhal.test");
    const viewerMetrics = await mockRequest<Schemas["MetricsSummary"]>("GET", "/metrics/summary", undefined, viewer);
    expect(viewerMetrics.staffByRole).not.toBeNull();
    expect(viewerMetrics.verificationBacklog).toBeNull();

    const ver = await signIn("ver@dekhbhal.test");
    const verMetrics = await mockRequest<Schemas["MetricsSummary"]>("GET", "/metrics/summary", undefined, ver);
    expect(verMetrics.verificationBacklog).toBeGreaterThan(0);
    expect(typeof verMetrics.oldestPendingAgeSeconds).toBe("number");
    expect(verMetrics.documentsExpiringIn30Days).toBeGreaterThanOrEqual(2);
    expect(verMetrics.staffByRole).toBeNull();
  });

  it("adds a category and sub-category, blocks activation without a price, then appends prices", async () => {
    const token = await signIn("sa@dekhbhal.test");
    const category = await mockRequest<Schemas["CategoryResponse"]>("POST", "/catalog/categories", {
      code: "HOME_NURSING",
      name: "Home Nursing",
    }, token);
    expect(category.id).toBeGreaterThan(3);

    const sub = await mockRequest<Schemas["SubCategoryResponse"]>(
      "POST",
      `/catalog/categories/${category.id}/subcategories`,
      { code: "NURSE_VISIT", name: "Nurse Visit", durationMinutes: 60, active: false },
      token,
    );
    await expect(
      mockRequest("POST", `/catalog/subcategories/${sub.id}/activate`, {}, token),
    ).rejects.toSatisfy((error: unknown) => isApiProblem(error, 422));

    const price = await mockRequest<Schemas["PriceResponse"]>(
      "POST",
      `/catalog/subcategories/${sub.id}/prices`,
      { amount: "800.00", currency: "INR", unit: "VISIT", commissionPercent: "15", effectiveFrom: "2027-01-01T00:00:00Z" },
      token,
    );
    expect(price.amount).toBe("800.00");
    await expect(
      mockRequest("POST", `/catalog/subcategories/${sub.id}/prices`, {
        amount: "810.00", currency: "INR", unit: "VISIT", commissionPercent: "15", effectiveFrom: "2027-01-01T00:00:00Z",
      }, token),
    ).rejects.toSatisfy((error: unknown) => isApiProblem(error, 409));

    const activated = await mockRequest<Schemas["SubCategoryResponse"]>(
      "POST",
      `/catalog/subcategories/${sub.id}/activate`,
      {},
      token,
    );
    expect(activated.active).toBe(true);
    expect(activated.currentPrice?.amount).toBe("800.00");
  });

  it("replaces document requirements for a category", async () => {
    const token = await signIn("sa@dekhbhal.test");
    const saved = await mockRequest<Schemas["RequirementsResponse"]>(
      "PUT",
      "/verification/document-requirements/3",
      [{ docTypeId: 1, mandatory: true, validityMonths: 36 }],
      token,
    );
    expect(saved.items).toHaveLength(1);
    expect(saved.items[0].validityMonths).toBe(36);
  });

  it("rejects assigning a suspended specialist with 409 and assigns an eligible one", async () => {
    const token = await signIn("sup@dekhbhal.test");
    const id = "40000000-0000-4000-8000-000000000006";
    const body = (specialistId: string) => ({ specialistId, reason: "Manual rescue" });
    await expect(
      mockRequest("POST", `/bookings/${id}/assign`, body("50000000-0000-4000-8000-000000000006"), token),
    ).rejects.toSatisfy((error: unknown) => isApiProblem(error, 409));
    const assigned = await mockRequest<Schemas["AdminBookingDetail"]>(
      "POST",
      `/bookings/${id}/assign`,
      body("50000000-0000-4000-8000-000000000005"),
      token,
    );
    expect(assigned.status).toBe("ASSIGNED");
    await expect(
      mockRequest("POST", `/bookings/${id}/assign`, body("50000000-0000-4000-8000-000000000005"), token),
    ).rejects.toSatisfy((error: unknown) => isApiProblem(error, 409));
  });

  it("masks booking contact by default and reveals only with pii:reveal", async () => {
    const id = "40000000-0000-4000-8000-000000000001";
    const sup = await signIn("sup@dekhbhal.test");
    const masked = await mockRequest<Schemas["AdminBookingDetail"]>("GET", `/bookings/${id}`, undefined, sup);
    expect(masked.contactPhone).toContain("•");
    await expect(mockRequest("GET", `/bookings/${id}?revealPii=true`, undefined, sup)).rejects.toSatisfy(
      (error: unknown) => isApiProblem(error, 403),
    );
    const ops = await signIn("ops@dekhbhal.test");
    const revealed = await mockRequest<Schemas["AdminBookingDetail"]>("GET", `/bookings/${id}?revealPii=true`, undefined, ops);
    expect(revealed.contactPhone).not.toContain("•");
    expect(revealed.piiRevealed).toBe(true);
  });

  it("filters timeseries metrics by permission", async () => {
    const query = "/metrics/timeseries?from=2026-12-01T00:00:00Z&to=2026-12-08T00:00:00Z";
    const sup = await signIn("sup@dekhbhal.test");
    const series = await mockRequest<Schemas["MetricsTimeseries"]>("GET", query, undefined, sup);
    expect(series.current.bookingsCreated).toBeGreaterThan(0);
    expect(series.current.grossBookingValuePaise).toBeNull();
    expect(series.previousTo).toBe("2026-12-01T00:00:00.000Z");
    expect(series.series).toHaveLength(7);
  });

  it("routes a refund through approval, de-duplicates by idempotency key and refuses self-approval", async () => {
    const ops = await signIn("ops@dekhbhal.test");
    const body = { bookingId: "40000000-0000-4000-8000-000000000003", amountPaise: 10000, reason: "Late arrival", idempotencyKey: "unit-refund-1" };
    const first = await mockRequest<Schemas["RefundResponse"]>("POST", "/refunds", body, ops);
    const again = await mockRequest<Schemas["RefundResponse"]>("POST", "/refunds", body, ops);
    expect(again.id).toBe(first.id);
    expect(first.status).toBe("PENDING");

    const sa = await signIn("sa@dekhbhal.test");
    const selfBody = { ...body, amountPaise: 1000, idempotencyKey: "unit-refund-2" };
    const own = await mockRequest<Schemas["RefundResponse"]>("POST", "/refunds", selfBody, sa);
    await expect(
      mockRequest("POST", `/approvals/${own.approvalId}/decision`, { decision: "APPROVE" }, sa),
    ).rejects.toSatisfy((error: unknown) => isApiProblem(error, 422));

    const fin = await signIn("fin@dekhbhal.test");
    await mockRequest("POST", `/approvals/${first.approvalId}/decision`, { decision: "APPROVE" }, fin);
    const refunds = await mockRequest<Schemas["RefundPage"]>("GET", "/refunds?bookingId=40000000-0000-4000-8000-000000000003", undefined, fin);
    expect(refunds.items.find((item) => item.id === first.id)?.status).toBe("PROCESSED");
  });

  it("refuses refunds above what the client paid", async () => {
    const ops = await signIn("ops@dekhbhal.test");
    const body = { bookingId: "40000000-0000-4000-8000-000000000003", amountPaise: 999999, reason: "Too much", idempotencyKey: "unit-refund-3" };
    await expect(mockRequest("POST", "/refunds", body, ops)).rejects.toSatisfy((error: unknown) => isApiProblem(error, 422));
  });

  it("locks a redeemed offer's value but allows pausing", async () => {
    const ops = await signIn("ops@dekhbhal.test");
    const id = "68000000-0000-4000-8000-000000000001";
    await expect(mockRequest("PATCH", `/offers/${id}`, { discountValue: 20 }, ops)).rejects.toSatisfy(
      (error: unknown) => isApiProblem(error, 409),
    );
    const paused = await mockRequest<Schemas["OfferResponse"]>("PATCH", `/offers/${id}`, { status: "PAUSED" }, ops);
    expect(paused.status).toBe("PAUSED");
    await mockRequest("PATCH", `/offers/${id}`, { status: "ACTIVE" }, ops);
  });

  it("shows approvers only the types they may decide, plus their own requests", async () => {
    const sup = await signIn("support2@dekhbhal.test");
    const page = await mockRequest<Schemas["ApprovalPage"]>("GET", "/approvals", undefined, sup);
    expect(page.items.every((item) => item.requestedBy === page.items[0]?.requestedBy)).toBe(true);
    expect(page.items.some((item) => item.type === "SUPER_ADMIN_GRANT")).toBe(false);
  });
});
