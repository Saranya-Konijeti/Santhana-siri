import { test, expect } from "@playwright/test";

test("landing page and Telugu switch work at 360px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await expect(page.getByText("Private, respectful care for couples seeking parenthood")).toBeVisible();
  await page.getByRole("button", { name: "తెలుగు" }).click();
  await expect(page.getByText("సంతాన లక్ష్మి")).toBeVisible();
  await page.screenshot({ path: "test-results/session-05/landing-360-telugu.png", fullPage: true });
});

for (const viewport of [
  { name: "360", width: 360, height: 800 },
  { name: "768", width: 768, height: 900 },
  { name: "1440", width: 1440, height: 1000 },
]) {
  for (const language of [
    { name: "english", button: "English", marker: "Private, respectful care for couples seeking parenthood" },
    { name: "telugu", button: "తెలుగు", marker: "సంతానాన్ని ఆశించే దంపతులకు గోప్యమైన, గౌరవమైన సంరక్షణ" },
  ]) {
    test(`captures ${language.name} landing page at ${viewport.name}px`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto("/");
      await page.getByRole("button", { name: language.button }).click();
      await expect(page.getByText(language.marker)).toBeVisible();
      await page.screenshot({
        path: `test-results/session-05/landing-${viewport.name}-${language.name}.png`,
        fullPage: true,
      });
    });
  }
}

test("keyboard-only login reaches the role workspace", async ({ page }) => {
  await page.goto("/login");
  for (let index = 0; index < 20; index += 1) {
    await page.keyboard.press("Tab");
    if (await page.evaluate(() => document.activeElement?.id === "username")) break;
  }
  await page.keyboard.type("synthetic.admin");
  await page.keyboard.press("Tab");
  await page.keyboard.type("SyntheticOnly!2026");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByRole("heading", { name: "Administrator workspace" })).toBeVisible();
});

for (const account of [
  { role: "ADMIN", label: "Administrator", username: "synthetic.admin" },
  { role: "DOCTOR", label: "Doctor", username: "synthetic.doctor1" },
  { role: "COUNSELLOR", label: "Counsellor", username: "synthetic.counsellor1" },
  { role: "COUPLE", label: "Couple", username: "synthetic.couple001" },
]) {
  test(`logs in the ${account.role} role`, async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Username").fill(account.username);
    await page.getByLabel("Password").fill("SyntheticOnly!2026");
    await page.getByRole("button", { name: "Sign in" }).click();
    if (account.role === "COUPLE") {
      await expect(page).toHaveURL(/\/app\/patient$/);
      await expect(page.getByRole("heading", { name: "Patient portal" })).toBeVisible();
      await expect(page.getByRole("navigation", { name: "Application navigation" }).getByRole("link")).toHaveCount(0);
    } else {
      await expect(page).toHaveURL(/\/app$/);
      await expect(page.getByRole("heading", { name: `${account.label} workspace` })).toBeVisible();
    }
  });
}

test("refreshes the web session after a full page reload", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Username").fill("synthetic.admin");
  await page.getByLabel("Password").fill("SyntheticOnly!2026");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Administrator workspace" })).toBeVisible();

  await page.reload();

  await expect(page.getByRole("heading", { name: "Administrator workspace" })).toBeVisible();
});

test("logs out and clears the browser session", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Username").fill("synthetic.admin");
  await page.getByLabel("Password").fill("SyntheticOnly!2026");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Administrator workspace" })).toBeVisible();

  await page.getByRole("button", { name: /synthetic\.admin/ }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/");
  await page.goto("/app");
  await expect(page).toHaveURL(/\/login$/);
});
