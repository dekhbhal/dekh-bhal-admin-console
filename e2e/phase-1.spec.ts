import { expect, test, type Page } from "@playwright/test";

const mockApi = process.env.ADMIN_MOCK_API !== "0";
const PASSWORD = "preview-pass-123";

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

test.describe("phase 1 access and read screens", () => {
  test.skip(!mockApi, "The local mock API is disabled by ADMIN_MOCK_API=0");

  test("redirects signed-out visitors to login", async ({ page }) => {
    await page.goto("/staff");
    await expect(page).toHaveURL(/\/login\?next=/);
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  });

  test("Viewer sees only the dashboard and direct protected URLs fail", async ({ page }) => {
    await signIn(page, "view@dekhbhal.test");

    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav.getByRole("link")).toHaveCount(1);
    await expect(nav.getByRole("link", { name: "Dashboard" })).toHaveAttribute("aria-current", "page");

    await page.goto("/staff");
    await expect(page.getByRole("heading", { name: "This page is not available" })).toBeVisible();
  });

  test("Super Admin sees staff rows, invites and approvals", async ({ page }) => {
    await signIn(page);

    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav.getByRole("link", { name: "Staff & roles" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Approvals" })).toBeVisible();

    await page.goto("/staff");
    await expect(page.getByRole("heading", { name: "Staff & roles" })).toBeVisible();
    const table = page.getByRole("table");
    await expect(table.getByRole("row", { name: /Asha Rao/ })).toBeVisible();
    await expect(table.getByRole("row", { name: /Farah Khan/ })).toBeVisible();

    await page.goto("/staff?q=farah");
    await expect(table.getByRole("row", { name: /Farah Khan/ })).toBeVisible();
    await expect(table.getByRole("row", { name: /Omar Shah/ })).toHaveCount(0);

    await page.goto("/approvals");
    await expect(page.getByText("Grant Super Admin to Farah Khan")).toBeVisible();
  });

  test("Finance sees a refund ready to decide and a Super Admin grant it cannot decide", async ({ page }) => {
    await signIn(page, "fin@dekhbhal.test");
    await page.goto("/approvals");
    await expect(page.getByText("Refund 1200 for booking BK-1042")).toBeVisible();
    await expect(page.getByText("Grant Super Admin to Farah Khan")).toBeVisible();
    await expect(page.getByText("Ready to decide").first()).toBeVisible();
    await expect(page.getByText("Second approver only").first()).toBeVisible();
  });

  test("Ops reads the full audit log", async ({ page }) => {
    await signIn(page, "ops@dekhbhal.test");
    await page.goto("/audit");
    await expect(page.getByText("invite.create")).toBeVisible();
    await expect(page.getByText("Asha Rao")).toBeVisible();
  });

  test("first sign-in enrols an authenticator and shows recovery codes once", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Work email").fill("new@dekhbhal.test");
    await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page).toHaveURL(/\/mfa\/setup/);

    await page.getByRole("button", { name: "Show setup key" }).click();
    await expect(page.getByText("Setup key:")).toBeVisible();
    await page.getByLabel("Authenticator code").fill("123456");
    await page.getByRole("button", { name: "Confirm and finish" }).click();
    await expect(page.getByText("Save your recovery codes")).toBeVisible();
    await expect(page.getByRole("listitem")).toHaveCount(10);

    await page.getByRole("link", { name: "Continue to the console" }).click();
    await expect(page).toHaveURL("/");
  });

  test("session stays in an httpOnly cookie, not in browser storage", async ({ page }) => {
    await signIn(page, "ops@dekhbhal.test");

    const exposed = await page.evaluate(() => ({
      storage: { ...localStorage, ...sessionStorage },
      cookie: document.cookie,
    }));
    expect(exposed.storage).toEqual({});
    expect(exposed.cookie).not.toContain("admin_session");
  });

  test("mobile layout does not scroll sideways", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await signIn(page);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test("disables and re-enables a staff account with an audited reason", async ({ page }) => {
    await signIn(page);
    await page.goto("/staff?q=ver");

    let row = page.getByRole("row", { name: /Vera Nair/ });
    await row.getByRole("button", { name: "Disable", exact: true }).click();
    await page.getByLabel("Reason").fill("Lost device, security review");
    await page.getByRole("button", { name: "Disable account" }).click();
    row = page.getByRole("row", { name: /Vera Nair/ });
    await expect(row.getByText("DISABLED")).toBeVisible();

    await row.getByRole("button", { name: "Re-enable", exact: true }).click();
    await page.getByLabel("Reason").fill("Device recovered");
    await page.getByRole("button", { name: "Re-enable account" }).click();
    row = page.getByRole("row", { name: /Vera Nair/ });
    await expect(row.getByText("ACTIVE")).toBeVisible();
  });

  test("replaces a role and creates then revokes an invite", async ({ page }) => {
    await signIn(page);
    await page.goto("/staff?q=sup");

    let row = page.getByRole("row", { name: /Sam Patel/ });
    await row.getByRole("button", { name: "Roles" }).click();
    await page.getByLabel("Role", { exact: true }).selectOption({ label: "VIEWER" });
    await page.getByLabel("Reason").fill("Cover role changed");
    await page.getByRole("button", { name: "Save role" }).click();
    row = page.getByRole("row", { name: /Sam Patel/ });
    await expect(row.getByText("VIEWER")).toBeVisible();

    await page.getByRole("button", { name: "Invite staff" }).click();
    await page.getByLabel("Work email").fill("newhire@dekhbhal.test");
    await page.getByLabel("Full name").fill("Nina Hire");
    await page.getByLabel("Role", { exact: true }).selectOption({ label: "SUPPORT" });
    await page.getByRole("button", { name: "Create invite" }).click();
    await expect(page.getByRole("status")).toContainText("Invite created");
    await page.getByRole("button", { name: "Done" }).click();

    const inviteRow = page.getByRole("row", { name: /newhire@dekhbhal.test/ });
    await expect(inviteRow).toBeVisible();
    await inviteRow.getByRole("button", { name: "Revoke" }).click();
    await page.getByRole("button", { name: "Revoke invite" }).click();
    await expect(page.getByRole("row", { name: /newhire@dekhbhal.test/ })).toHaveCount(0);
  });

  test("Finance approves a refund and the row leaves the pending queue", async ({ page }) => {
    await signIn(page, "fin@dekhbhal.test");
    await page.goto("/approvals?status=PENDING");

    const row = page.getByRole("row", { name: /Refund 1200 for booking BK-1042/ });
    await row.getByRole("button", { name: "Approve", exact: true }).click();
    await page.getByRole("button", { name: "Approve", exact: true }).click();

    await page.goto("/approvals");
    const decided = page.getByRole("row", { name: /Refund 1200 for booking BK-1042/ });
    await expect(decided.getByText("APPROVED")).toBeVisible();
  });
});
