import { expect, test, type Page } from "@playwright/test";

const mockApi = process.env.ADMIN_MOCK_API !== "0";
const PASSWORD = "preview-pass-123";
const SUPPORT = "support2@dekhbhal.test";
const COMPLETED_BOOKING = "40000000-0000-4000-8000-000000000004";
const IN_PROGRESS_BOOKING = "40000000-0000-4000-8000-000000000003";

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

async function requestRefund(page: Page, bookingId: string, amount: string, reason: string, double = false) {
  await page.goto("/finance?tab=refunds");
  await page.getByRole("button", { name: "Request refund" }).click();
  await page.getByLabel("Booking ID").fill(bookingId);
  await page.getByLabel("Amount (₹)").fill(amount);
  await page.getByLabel("Reason").fill(reason);
  const send = page.getByRole("button", { name: "Send for approval" });
  if (double) await send.dblclick();
  else await send.click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
}

test.describe("phase 4 money, offers and discounts", () => {
  test.skip(!mockApi, "The local mock API is disabled by ADMIN_MOCK_API=0");
  test.describe.configure({ mode: "serial" });

  test("Ops requests a refund once despite a double submit, and Finance approves it with booking context", async ({ page }) => {
    await signIn(page, "ops@dekhbhal.test");
    await requestRefund(page, COMPLETED_BOOKING, "50.00", "Specialist arrived late (e2e)", true);
    await expect(page.getByRole("row", { name: /Specialist arrived late \(e2e\)/ })).toHaveCount(1);

    await signIn(page, "fin@dekhbhal.test");
    await page.goto("/approvals");
    const row = page.getByRole("row", { name: /Refund ₹50\.00/ });
    await expect(row.getByRole("link", { name: /Booking 00000004 · ₹50\.00 · PENDING/ })).toBeVisible();
    await row.getByRole("button", { name: "Approve", exact: true }).click();
    await page.getByRole("button", { name: "Approve", exact: true }).click();
    await expect(page.getByRole("row", { name: /Refund ₹50\.00/ })).toHaveCount(0);

    await page.goto("/finance?tab=refunds");
    await expect(page.getByRole("row", { name: /Specialist arrived late \(e2e\)/ }).getByText("PROCESSED")).toBeVisible();
  });

  test("a requester cannot approve their own refund", async ({ page }) => {
    await signIn(page);
    await requestRefund(page, IN_PROGRESS_BOOKING, "20.00", "Goodwill credit (e2e)");
    await page.goto("/approvals");
    const row = page.getByRole("row", { name: /Refund ₹20\.00/ });
    await expect(row.getByText("Your request · another person must decide")).toBeVisible();
    await expect(row.getByRole("button", { name: "Approve", exact: true })).toHaveCount(0);
  });

  test("Finance retries a failed payout", async ({ page }) => {
    await signIn(page, "fin@dekhbhal.test");
    await page.goto("/finance?tab=payouts");
    const failed = page.getByRole("row", { name: /Beneficiary bank rejected/ });
    await failed.getByRole("button", { name: "Retry" }).click();
    await page.getByRole("button", { name: "Retry payout" }).click();
    await expect(page.getByRole("row", { name: /Beneficiary bank rejected/ }).getByText("PAID")).toBeVisible();
  });

  test("Ops creates an offer with a commission warning, then pauses it", async ({ page }) => {
    await signIn(page, "ops@dekhbhal.test");
    await page.goto("/offers");
    await page.getByRole("button", { name: "Create offer" }).click();
    await page.getByLabel("Name").fill("Winter companionship 20%");
    await page.getByLabel("Code").fill("winter20");
    await page.getByLabel("Discount value").fill("20");
    await page.getByLabel("Applies to").selectOption({ label: "Companionship" });
    await page.getByLabel("Valid from").fill("2027-01-01T00:00");
    await page.getByLabel("Valid to").fill("2027-02-01T00:00");
    await expect(page.getByText("Discount exceeds platform commission")).toBeVisible();
    await page.getByRole("dialog").getByRole("button", { name: "Create offer" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);

    const row = page.getByRole("row", { name: /Winter companionship 20%/ });
    await expect(row.getByText("WINTER20")).toBeVisible();
    await expect(row.getByText("Elder Care › Companionship")).toBeVisible();
    await row.getByRole("button", { name: "Pause" }).click();
    await page.getByRole("button", { name: "Pause offer" }).click();
    await expect(page.getByRole("row", { name: /Winter companionship 20%/ }).getByText("PAUSED")).toBeVisible();
  });

  test("exports refunds as CSV", async ({ page }) => {
    await signIn(page, "fin@dekhbhal.test");
    await page.goto("/finance?tab=refunds");
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Export CSV" }).click()]);
    expect(download.suggestedFilename()).toMatch(/^refunds-\d{4}-\d{2}-\d{2}\.csv$/);
    const stream = await download.createReadStream();
    let csv = "";
    for await (const chunk of stream) csv += chunk;
    expect(csv.split("\r\n")[0]).toBe("id,bookingId,paymentOrderId,approvalId,amountPaise,reason,status,gatewayRefundId,createdAt,processedAt");
    expect(csv).toContain("Convenience fee");
  });

  test("forbidden roles cannot reach finance, offers management or exports", async ({ page }) => {
    await signIn(page, SUPPORT);
    await page.goto("/finance");
    await expect(page.getByRole("heading", { name: "This page is not available" })).toBeVisible();
    const exportResponse = await page.request.get("/finance/export?type=refunds");
    expect(exportResponse.status()).toBe(403);
    await page.goto("/offers");
    await expect(page.getByRole("heading", { name: "Offers & discounts" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Create offer" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Pause" })).toHaveCount(0);

    await signIn(page, "view@dekhbhal.test");
    await page.goto("/offers");
    await expect(page.getByRole("heading", { name: "This page is not available" })).toBeVisible();
    await expect(page.getByText("Gross booking value")).toHaveCount(0);
  });

  test("dashboard shows money cards only with metrics:money", async ({ page }) => {
    await signIn(page, "fin@dekhbhal.test");
    await expect(page.getByText("Gross booking value")).toBeVisible();
    await expect(page.getByText("Discount cost")).toBeVisible();
    await expect(page.getByText("Payout failed")).toHaveCount(0); // retried above, so no longer needs attention

    await signIn(page, SUPPORT);
    await expect(page.getByText("Fill rate")).toBeVisible();
    await expect(page.getByText("Gross booking value")).toHaveCount(0);
  });
});
