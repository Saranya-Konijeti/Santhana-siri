import { expect, test } from "@playwright/test";

async function loginAsCounsellor(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.getByLabel("Username").fill("synthetic.counsellor1");
  await page.getByLabel("Password").fill("SyntheticOnly!2026");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Counsellor workspace" })).toBeVisible();
}

async function fillRegistration(page: import("@playwright/test").Page, suffix: string) {
  await page.getByLabel("Shared contact number").fill(`98765${suffix.slice(-5)}`);
  await page.getByLabel("Full name", { exact: true }).nth(0).fill(`Synthetic Female ${suffix}`);
  await page.getByLabel("Age in completed years").nth(0).fill("29");
  await page.getByLabel("Full name", { exact: true }).nth(1).fill(`Synthetic Male ${suffix}`);
  await page.getByLabel("Age in completed years").nth(1).fill("32");
  await page.getByLabel("Address").fill(`Synthetic test address ${suffix}`);
  await page.locator('[name="femaleOccupation"]').fill("Synthetic occupation");
  await page.locator('[name="maleOccupation"]').fill("Synthetic occupation");
  await page.locator('[name="dateOfMarriage"]').fill("2023-06-15");
  await page.locator('[name="cohabitationStartDate"]').fill("2023-07-20");
  await page.getByLabel("The female partner has consented to programme registration and creation of an individual account.").check();
  await page.getByLabel("The male partner has consented to programme registration and creation of an individual account.").check();
}

test("counsellor registers both partners, sees duplicate warning, and records a reason", async ({ page }) => {
  const suffix = Date.now().toString();
  await loginAsCounsellor(page);
  await page.getByRole("link", { name: "Register couple" }).click();
  await fillRegistration(page, suffix);
  const villageSelect = page.locator('[name="villageId"]');
  await expect(villageSelect.locator("option").nth(1)).toBeAttached();
  const villageId = await villageSelect.locator("option").nth(1).getAttribute("value");
  await villageSelect.selectOption(villageId!);

  await page.getByRole("button", { name: "Check for possible duplicate" }).click();
  await expect(page.getByRole("status")).toContainText("No possible duplicate found");
  await page.getByRole("button", { name: "Register couple" }).click();
  await expect(page.getByRole("heading", { name: "One-time account credential slip" })).toBeVisible();
  const coupleId = await page.locator(".credential-slip code").first().textContent();
  expect(coupleId).toMatch(/^SL-WG-\d{4}-\d{6}-[0-9A-Z]$/);
  const credentialCodes = await page.locator(".credential-slip code").allTextContents();
  expect(credentialCodes).toHaveLength(7);
  expect(credentialCodes[1]).toMatch(/^SLP-WG-/);
  expect(credentialCodes[2]).toMatch(/^SLP-WG-/);
  expect(credentialCodes[3]).toMatch(/^Temp-/);
  expect(credentialCodes[4]).toMatch(/^SLP-WG-/);
  expect(credentialCodes[5]).toMatch(/^SLP-WG-/);
  expect(credentialCodes[6]).toMatch(/^Temp-/);
  await expect(page.getByRole("button", { name: "Print credential slip" })).toBeVisible();

  await page.goto("/app/registration");
  await fillRegistration(page, suffix);
  await villageSelect.selectOption(villageId!);
  await page.getByRole("button", { name: "Check for possible duplicate" }).click();
  await expect(
    page.locator('div[role="alert"]').filter({ hasText: "A possible match exists" }),
  ).toBeVisible();
  const submit = page.getByRole("button", { name: "Register couple" });
  await expect(submit).toBeDisabled();
  await page.getByLabel("Reason to continue after duplicate warning").fill("Synthetic duplicate verification for Session 07");
  await expect(submit).toBeEnabled();
  await submit.click();
  await expect(page.getByRole("heading", { name: "One-time account credential slip" })).toBeVisible();
  const duplicateCoupleId = await page.locator(".credential-slip code").first().textContent();

  await page.getByRole("button", { name: "View my couples" }).click();
  await expect(page).toHaveURL(/\/app\/my-couples$/);
  await page.getByLabel("Search ID or partner name").fill(duplicateCoupleId!);
  await expect(page.getByRole("cell", { name: duplicateCoupleId! })).toBeVisible();
  await page.getByRole("link", { name: "View overview" }).click();
  await expect(page.getByText("Registration details")).toBeVisible();
  await expect(page.getByText("Synthetic duplicate verification for Session 07")).toBeVisible();
});
