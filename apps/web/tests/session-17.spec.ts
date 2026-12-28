import { expect, test } from "@playwright/test";

test("Doctor can review clinical sections and reach follow-up scheduling", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Username").fill("synthetic.doctor1");
  await page.getByRole("textbox", { name: "Password" }).fill("SyntheticOnly!2026");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Doctor workspace" })).toBeVisible();

  await page.goto("/app/clinical-cases/SL-WG-2026-000101-H");
  await expect(
    page.getByRole("heading", { name: "Stage 2 — Clinical examination & basic investigations" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Stage 3 — Doctor clinical decisions" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Clinical classification" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Primary-care management plan" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Final case summary" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Version history" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Request information" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign Off this version" })).toBeVisible();
  await expect(page.locator('input[name="FEMALE.heightCm"]')).toBeEnabled();
  await expect(page.getByRole("link", { name: "Medical documents" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Referrals and follow-up" })).toBeVisible();

  await page.goto("/app/care/SL-WG-2026-000101-H");
  await expect(page.getByRole("heading", { name: "Counselling, referrals and follow-up" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Schedule appointment" })).toBeVisible();
});
