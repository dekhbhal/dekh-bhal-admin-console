import { expect, test, type Page } from "@playwright/test";

const mockApi = process.env.ADMIN_MOCK_API !== "0";
const PASSWORD = "preview-pass-123";
const SUPPORT = "support2@dekhbhal.test";
const BOOKING = {
  nearStart: "40000000-0000-4000-8000-000000000001",
  otpOverdue: "40000000-0000-4000-8000-000000000002",
  inProgress: "40000000-0000-4000-8000-000000000003",
  redispatch: "40000000-0000-4000-8000-000000000007",
};
const PRIYA = "60000000-0000-4000-8000-000000000001";
const SUSPENDED_SPECIALIST = "50000000-0000-4000-8000-000000000006";
const ELIGIBLE_SPECIALIST = "50000000-0000-4000-8000-000000000005";

async function signIn(page: Page, email = "sa@dekhbhal.test") {
  await page.goto("/login");
  await page.getByLabel("Work email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/\/mfa/);
  await page.getByLabel("Authentication code").fill("123456");
  await page.getByRole("button", { name: "Verify and sign in" }).click();
  await expect(page).toHaveURL("/");
}

async function confirm(page: Page, reason: string, button: string) {
  await page.getByLabel("Reason").fill(reason);
  await page.getByRole("button", { name: button, exact: true }).click();
}

test.describe("phase 3 booking operations and safety", () => {
  test.skip(!mockApi, "The local mock API is disabled by ADMIN_MOCK_API=0");
  test.describe.configure({ mode: "serial" });

  test("dashboard shows needs attention above booking trends", async ({ page }) => {
    await signIn(page, "ops@dekhbhal.test");
    const attention = page.getByRole("heading", { name: "Needs attention" });
    await expect(attention).toBeVisible();
    await expect(page.getByText("Unassigned near start")).toBeVisible();
    await expect(page.getByText("Fill rate")).toBeVisible();
    await expect(page.getByText("Time to assign · 90th percentile")).toBeVisible();
    const attentionBox = await attention.boundingBox();
    const trendsBox = await page.getByText("Fill rate").boundingBox();
    expect(attentionBox!.y).toBeLessThan(trendsBox!.y);
  });

  test("bookings list polls and opens the offer timeline", async ({ page }) => {
    await signIn(page, SUPPORT);
    await page.goto("/bookings");
    await expect(page.getByText("Live · refreshes every 12s")).toBeVisible();
    await page.getByRole("link", { name: BOOKING.nearStart.slice(-8) }).click();
    await expect(page.getByRole("heading", { name: "Offer timeline" })).toBeVisible();
    await expect(page.getByText("DECLINED")).toBeVisible();
  });

  test("rejected assignment shows the 409 reason, then an eligible specialist is assigned", async ({ page }) => {
    await signIn(page, SUPPORT);
    await page.goto(`/bookings/${BOOKING.nearStart}`);
    await page.getByRole("button", { name: "Assign manually" }).click();
    await page.getByLabel("Specialist ID").fill(SUSPENDED_SPECIALIST);
    await confirm(page, "Client asked for this carer", "Assign");
    await expect(page.getByRole("alert")).toContainText("Assignment rejected");

    await page.getByLabel("Specialist ID").fill(ELIGIBLE_SPECIALIST);
    await page.getByRole("button", { name: "Assign", exact: true }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByText("ASSIGNED", { exact: true }).first()).toBeVisible();
  });

  test("re-dispatches a searching booking", async ({ page }) => {
    await signIn(page, SUPPORT);
    await page.goto(`/bookings/${BOOKING.redispatch}`);
    await page.getByRole("button", { name: "Re-dispatch" }).click();
    await confirm(page, "Specialist not responding", "Re-dispatch");
    await expect(page.getByText("WITHDRAWN")).toBeVisible();
    await expect(page.getByText("#2")).toBeVisible();
  });

  test("records a Start OTP exception with evidence", async ({ page }) => {
    await signIn(page, SUPPORT);
    await page.goto(`/bookings/${BOOKING.otpOverdue}`);
    await page.getByRole("button", { name: "OTP exception" }).click();
    await page.getByLabel("Evidence").fill("Call with client confirmed arrival; SMS not delivered");
    await confirm(page, "OTP SMS outage", "Record exception");
    await expect(page.getByText("IN_PROGRESS", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("OTP SMS outage")).toBeVisible();
  });

  test("cancels a booking with a reason", async ({ page }) => {
    await signIn(page, "ops@dekhbhal.test");
    await page.goto(`/bookings/${BOOKING.otpOverdue}`);
    await expect(page.getByRole("button", { name: "Cancel booking" })).toHaveCount(0); // now in progress
    await page.goto(`/bookings/${BOOKING.nearStart}`);
    await page.getByRole("button", { name: "Cancel booking" }).click();
    await confirm(page, "Client cancelled by phone", "Cancel booking");
    await expect(page.getByText("CANCELLED", { exact: true }).first()).toBeVisible();
  });

  test("reveals a masked field through the audited API", async ({ page }) => {
    await signIn(page, "ops@dekhbhal.test");
    await page.goto(`/users/${PRIYA}`);
    await expect(page.getByText("+91 ••••• 101").first()).toBeVisible();
    await page.getByRole("button", { name: "Reveal", exact: true }).first().click();
    await expect(page.getByText("+919800000101")).toBeVisible();

    await page.getByRole("button", { name: "Reveal care details" }).click();
    await expect(page.getByText("Penicillin")).toBeVisible();

    await page.goto("/audit");
    await expect(page.getByText("user.pii.reveal").first()).toBeVisible();
  });

  test("Support sees masked values without reveal, and incidents list", async ({ page }) => {
    await signIn(page, SUPPORT);
    await page.goto(`/users/${PRIYA}`);
    await expect(page.getByText("+91 ••••• 101").first()).toBeVisible();
    await expect(page.getByRole("button", { name: /Reveal/ })).toHaveCount(0);

    await page.goto("/incidents");
    await page.getByRole("link", { name: /CONDUCT/ }).click();
    await expect(page.getByText("Called specialist; awaiting written statement.")).toBeVisible();
  });

  test("forbidden roles cannot open bookings, users or incidents", async ({ page }) => {
    await signIn(page, "ver@dekhbhal.test");
    for (const path of ["/bookings", `/bookings/${BOOKING.inProgress}`, "/users", "/incidents"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { name: "This page is not available" })).toBeVisible();
    }
    await expect(page.getByRole("link", { name: "Bookings" })).toHaveCount(0);
  });
});
