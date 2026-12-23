import { expect, test, type Page } from "@playwright/test";

const mockApi = process.env.ADMIN_MOCK_API !== "0";
const PASSWORD = "preview-pass-123";

async function signIn(page: Page, email = "sa@dekhbhal.test", password = PASSWORD) {
  await page.goto("/login");
  await page.getByLabel("Work email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/\/mfa/);
  await page.getByLabel("Authentication code").fill("123456");
  await page.getByRole("button", { name: "Verify and sign in" }).click();
  await expect(page).toHaveURL("/");
}

test.describe("phase 1 access and read screens (contract v0.2)", () => {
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
    const table = page.getByRole("table").first();
    await expect(table.getByRole("row", { name: /Asha Rao/ })).toBeVisible();
    await expect(table.getByRole("row", { name: /Farah Khan/ })).toBeVisible();
    const invites = page.getByRole("region", { name: "Pending invites" });
    await expect(invites.getByRole("row", { name: /invitee@dekhbhal\.test/ })).toBeVisible();

    await page.goto("/approvals");
    await expect(page.getByText("Grant Super Admin to Farah Khan")).toBeVisible();
  });

  test("Finance sees a refund ready to decide but not a Super Admin grant", async ({ page }) => {
    // Contract: non-SA staff see only approval types they may decide, plus their own requests.
    await signIn(page, "fin@dekhbhal.test");
    await page.goto("/approvals");
    await expect(page.getByText("Refund 1200 for booking BK-1042")).toBeVisible();
    await expect(page.getByText("Ready to decide").first()).toBeVisible();
    await expect(page.getByText("Grant Super Admin to Farah Khan")).toHaveCount(0);
  });

  test("Ops reads the full audit log", async ({ page }) => {
    await signIn(page, "ops@dekhbhal.test");
    await page.goto("/audit");
    await expect(page.getByText("invite.create")).toBeVisible();
    await expect(page.getByText("approval.request").first()).toBeVisible();
  });

  test("accepting an invite shows enrollment material once, then the new account signs in", async ({ page }) => {
    await page.goto("/accept-invite?token=preview-invite-token");
    await page.getByLabel("Password", { exact: true }).fill("password-1234");
    await page.getByLabel("Confirm password").fill("password-1234");
    await page.getByRole("button", { name: "Accept invite" }).click();
    await expect(page.getByText("Save your recovery codes")).toBeVisible();
    await expect(page.getByRole("img", { name: "Authenticator setup QR code" })).toBeVisible();
    await expect(page.getByRole("listitem")).toHaveCount(10);

    await page.getByRole("link", { name: "Continue to sign in" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await signIn(page, "invitee@dekhbhal.test", "password-1234");
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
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

  test("disables a staff account (contract has no re-enable endpoint)", async ({ page }) => {
    await signIn(page);
    await page.goto("/staff");

    // Disable an account nothing else uses: test files share one mock server.
    const row = page.getByRole("row", { name: /Nia Thomas/ });
    await row.getByRole("button", { name: "Disable", exact: true }).click();
    await page.getByRole("button", { name: "Disable account" }).click();
    await expect(page.getByRole("row", { name: /Nia Thomas/ }).getByText("DISABLED", { exact: true })).toBeVisible();
  });

  test("replaces roles and creates then revokes an invite", async ({ page }) => {
    await signIn(page);
    await page.goto("/staff");

    let row = page.getByRole("row", { name: /Sam Patel/ });
    await row.getByRole("button", { name: "Roles" }).click();
    await page.getByLabel(/SUPPORT/).uncheck();
    await page.getByLabel(/VIEWER/).check();
    await page.getByRole("button", { name: "Save roles" }).click();
    row = page.getByRole("row", { name: /Sam Patel/ });
    await expect(row.getByText("VIEWER")).toBeVisible();

    await page.getByRole("button", { name: "Invite staff" }).click();
    await page.getByLabel("Work email").fill("newhire@dekhbhal.test");
    await page.getByLabel("Full name").fill("Nina Hire");
    await page.getByLabel(/SUPPORT/).check();
    await page.getByRole("button", { name: "Create invite" }).click();
    await expect(page.getByText("Invite created.").first()).toBeVisible();
    await expect(page.getByText(/accept-invite\?token=/)).toBeVisible();
    await page.getByRole("button", { name: "Done" }).click();

    const invites = page.getByRole("region", { name: "Pending invites" });
    const inviteRow = invites.getByRole("row", { name: /newhire@dekhbhal\.test/ });
    await expect(inviteRow).toBeVisible();
    await inviteRow.getByRole("button", { name: "Revoke" }).click();
    await page.getByRole("button", { name: "Revoke invite" }).click();
    await expect(invites.getByRole("row", { name: /newhire@dekhbhal\.test/ })).toHaveCount(0);
  });

  test("Finance approves a refund and it leaves the pending queue", async ({ page }) => {
    await signIn(page, "fin@dekhbhal.test");
    await page.goto("/approvals?status=PENDING");

    const row = page.getByRole("row", { name: /Refund 1200 for booking BK-1042/ });
    await row.getByRole("button", { name: "Approve", exact: true }).click();
    await page.getByRole("button", { name: "Approve", exact: true }).click();

    await page.goto("/approvals?status=APPROVED");
    const decided = page.getByRole("row", { name: /Refund 1200 for booking BK-1042/ });
    await expect(decided.getByText("APPROVED")).toBeVisible();
  });
});
