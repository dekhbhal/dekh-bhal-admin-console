import { expect, test, type Page } from "@playwright/test";

const mockApi = process.env.ADMIN_MOCK_API !== "0";
const PASSWORD = "preview-pass-123";
const MEERA = "50000000-0000-4000-8000-000000000001";
const RAVI = "50000000-0000-4000-8000-000000000002";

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

function documentCard(page: Page, docTypeName: string) {
  return page.locator("section").filter({ has: page.getByRole("heading", { name: docTypeName }) });
}

test.describe("phase 2 verification, specialists, catalog and counts", () => {
  test.skip(!mockApi, "The local mock API is disabled by ADMIN_MOCK_API=0");

  test("dashboard shows permission-filtered counts", async ({ page }) => {
    await signIn(page);
    await expect(page.getByText("Staff · SUPER_ADMIN")).toBeVisible();
    await expect(page.getByText("Pending documents")).toBeVisible();
    await expect(page.getByText("Documents expiring in 30 days")).toBeVisible();

    await signIn(page, "view@dekhbhal.test");
    await expect(page.getByText("Staff · SUPER_ADMIN")).toBeVisible();
    await expect(page.getByText("Pending documents")).toHaveCount(0);
  });

  test("Finance is forbidden from verification and sees a read-only catalog", async ({ page }) => {
    await signIn(page, "fin@dekhbhal.test");

    await page.goto("/verification");
    await expect(page.getByRole("heading", { name: "This page is not available" })).toBeVisible();

    await page.goto("/catalog");
    await expect(page.getByRole("link", { name: /Elder Care/ })).toBeVisible();
    await expect(page.getByRole("button", { name: "Add category" })).toHaveCount(0);
    await expect(page.getByText("Add a price")).toHaveCount(0);
  });

  test("verifier claims a case and approves one document", async ({ page }) => {
    await signIn(page, "ver@dekhbhal.test");
    await page.goto("/verification");
    await expect(page.getByRole("cell", { name: "Meera Joshi" })).toBeVisible();

    await page.goto(`/verification/${MEERA}`);
    await page.getByRole("button", { name: "Claim case" }).click();
    await expect(page.getByText("You claimed this case")).toBeVisible();

    const card = documentCard(page, "Government ID");
    await card.getByRole("button", { name: "Approve", exact: true }).click();
    await page.getByRole("button", { name: "Approve document" }).click();
    await expect(documentCard(page, "Government ID").getByText("APPROVED")).toBeVisible();
  });

  test("verifier rejects a document with a reason code", async ({ page }) => {
    await signIn(page, "ver@dekhbhal.test");
    await page.goto(`/verification/${RAVI}`);
    await page.getByRole("button", { name: "Claim case" }).click();
    await expect(page.getByText("You claimed this case")).toBeVisible();

    const card = documentCard(page, "Address Proof");
    await card.getByRole("button", { name: "Reject", exact: true }).click();
    await page.getByLabel("Reason code").selectOption("EXPIRED");
    await page.getByLabel("Note to specialist (optional)").fill("This proof is out of date");
    await page.getByRole("button", { name: "Reject document" }).click();
    await expect(documentCard(page, "Address Proof").getByText(/Rejected: Expired document/)).toBeVisible();
  });

  test("stale decision shows a reload warning", async ({ browser }) => {
    const contextA = await browser.newContext();
    const contextB = await browser.newContext();
    const pageA = await contextA.newPage();
    const pageB = await contextB.newPage();
    await signIn(pageA, "ver@dekhbhal.test");
    await signIn(pageB, "ver@dekhbhal.test");

    await pageA.goto(`/verification/${MEERA}`);
    const claim = pageA.getByRole("button", { name: "Claim case" });
    if (await claim.isVisible().catch(() => false)) {
      await claim.click();
      await expect(pageA.getByText("You claimed this case")).toBeVisible();
    }
    await pageB.goto(`/verification/${MEERA}`);
    await expect(documentCard(pageA, "Address Proof").getByText("PENDING")).toBeVisible();

    // B decides first, bumping the document version behind A's back.
    await documentCard(pageB, "Address Proof").getByRole("button", { name: "Approve", exact: true }).click();
    await pageB.getByRole("button", { name: "Approve document" }).click();
    await pageB.reload();
    await expect(documentCard(pageB, "Address Proof").getByText("APPROVED")).toBeVisible();

    // A submits against the stale version and gets the 409 path.
    await documentCard(pageA, "Address Proof").getByRole("button", { name: "Reject", exact: true }).click();
    await pageA.getByLabel("Reason code").selectOption("BLURRED");
    await pageA.getByRole("button", { name: "Reject document" }).click();
    await expect(pageA.getByRole("alert")).toContainText("changed since the page loaded");

    await contextA.close();
    await contextB.close();
  });

  test("Super Admin suspends and reinstates a specialist with reasons", async ({ page }) => {
    await signIn(page);
    await page.goto("/specialists");

    const row = page.getByRole("row", { name: /Ravi Kumar/ });
    await row.getByRole("button", { name: "Suspend", exact: true }).click();
    await page.getByLabel("Reason").fill("Safeguarding investigation opened");
    await page.getByRole("button", { name: "Suspend specialist" }).click();
    await expect(page.getByRole("row", { name: /Ravi Kumar/ }).getByText("SUSPENDED")).toBeVisible();

    await page.getByRole("row", { name: /Ravi Kumar/ }).getByRole("button", { name: "Reinstate", exact: true }).click();
    await page.getByLabel("Reason").fill("Investigation closed with no findings");
    await page.getByRole("button", { name: "Reinstate specialist" }).click();
    await expect(page.getByRole("row", { name: /Ravi Kumar/ }).getByText("IN_REVIEW")).toBeVisible();
  });

  test("adds a category and sub-category, then appends two prices", async ({ page }) => {
    await signIn(page);
    await page.goto("/catalog");

    await page.getByRole("button", { name: "Add category" }).click();
    await page.getByLabel("Code").fill("HOME_NURSING");
    await page.getByLabel("Name").fill("Home Nursing");
    await page.getByRole("button", { name: "Create category" }).click();
    await expect(page.getByRole("link", { name: /Home Nursing/ })).toBeVisible();

    await page.getByRole("button", { name: "Add sub-category" }).click();
    await page.getByLabel("Code").fill("NURSE_VISIT");
    await page.getByLabel("Name").fill("Nurse Visit");
    await page.getByLabel("Duration (minutes)").fill("60");
    await page.getByRole("button", { name: "Create sub-category" }).click();
    await expect(page.getByRole("link", { name: /Nurse Visit/ }).first()).toBeVisible();

    await page.getByRole("link", { name: /Nurse Visit/ }).first().click();
    await page.getByLabel("Amount").fill("800.00");
    await page.getByLabel("Effective from").fill("2027-01-01T00:00");
    await page.getByRole("button", { name: "Add price" }).click();
    await expect(page.getByText("Price added to history")).toBeVisible();
    await expect(page.getByText("800.00 INR", { exact: true })).toBeVisible();

    await page.getByLabel("Amount").fill("850.00");
    await page.getByLabel("Effective from").fill("2027-02-01T00:00");
    await page.getByRole("button", { name: "Add price" }).click();
    await expect(page.getByText("850.00 INR", { exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByText("850.00 INR", { exact: true })).toBeVisible();
  });
});
