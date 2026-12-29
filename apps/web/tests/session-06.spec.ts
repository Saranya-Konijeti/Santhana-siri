import { expect, test, type Locator } from "@playwright/test";

async function selectOptionContaining(select: Locator, text: string) {
  const value = await select.locator("option").evaluateAll(
    (options, expectedText) =>
      options.find((option) => option.textContent?.includes(expectedText))?.getAttribute("value"),
    text,
  );
  expect(value).not.toBeNull();
  await select.selectOption(value!);
}

test("admin creates a PHC and doctor, doctor creates a counsellor, counsellor changes password", async ({ page }) => {
  const suffix = Date.now().toString();
  const phcCode = `S06-${suffix}`;
  const phcName = `Synthetic Session 06 PHC ${suffix}`;
  const doctorUsername = `synthetic.s06doctor${suffix}`;
  const counsellorUsername = `synthetic.s06counsellor${suffix}`;
  const doctorPassword = "DoctorChanged!2026";
  const counsellorPassword = "CounsellorChanged!2026";

  await page.goto("/login");
  await page.getByLabel("Username").fill("synthetic.admin");
  await page.getByLabel("Password").fill("SyntheticOnly!2026");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Administrator workspace" })).toBeVisible();

  await page.getByRole("link", { name: "PHCs & villages" }).click();
  await page.getByLabel("Facility code").fill(phcCode);
  await page.getByLabel("Facility name").fill(phcName);
  await page.getByRole("button", { name: "Create facility" }).click();
  await expect(page.getByRole("heading", { name: new RegExp(phcName) })).toBeVisible();
  await page.getByLabel("Village name").fill(`Synthetic Village ${suffix}`);
  await page.getByRole("button", { name: "Create village" }).click();
  await expect(page.getByText(`Synthetic Village ${suffix}`)).toBeVisible();

  await page.getByRole("link", { name: "Staff" }).click();
  await page.getByLabel("Full name").fill(`Synthetic Session 06 Doctor ${suffix}`);
  await page.locator('[name="doctor-username"]').fill(doctorUsername);
  await page.locator('[name="doctor-designation"]').fill("Synthetic programme doctor");
  await page.getByLabel("Assigned PHC (optional)").selectOption({ label: `${phcCode} — ${phcName}` });
  await page.getByRole("button", { name: "Create doctor" }).click();
  const doctorTemporaryPassword = await page.getByTestId("temporary-password").textContent();
  expect(doctorTemporaryPassword).toMatch(/^Temp-/);
  await page.getByLabel("Search name, username or designation").fill(doctorUsername);
  const doctorRow = page.getByRole("row").filter({ hasText: doctorUsername });
  await doctorRow.getByRole("button", { name: "Assign PHC" }).click();
  await page.locator('[role="dialog"] select').selectOption({ label: "PHC-WG-01 — Synthetic PHC One" });
  await page.getByRole("button", { name: "Confirm" }).click();
  await doctorRow.getByRole("button", { name: "View doctor caseload" }).click();
  await expect(page.getByRole("heading", { name: /Cases in this doctor's PHCs/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Counsellors linked to this doctor's PHCs and cases/ })).toBeVisible();
  await expect(page.getByText(/Cases in this doctor's PHCs:.*PHC-WG-01/)).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/");
  await page.goto("/login");
  await page.getByLabel("Username").fill(doctorUsername);
  await page.getByLabel("Password").fill(doctorTemporaryPassword!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/change-password$/);
  await page.getByLabel("Current password").fill(doctorTemporaryPassword!);
  await page.getByLabel("New password").fill(doctorPassword);
  await page.getByRole("button", { name: "Save new password" }).click();
  await expect(page.getByText("Your password was changed successfully.")).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("heading", { name: "Doctor workspace" }).waitFor();

  await page.getByRole("link", { name: "Counsellors & teams" }).click();
  await page.getByLabel("Full name").fill(`Synthetic Session 06 Counsellor ${suffix}`);
  await page.locator('[name="counsellor-username"]').fill(counsellorUsername);
  await page.locator('[name="counsellor-designation"]').fill("Synthetic health educator");
  await page.locator('[name="counsellor-sex"]').selectOption("FEMALE");
  await page.locator('[name="counsellor-phc"]').selectOption({ label: `${phcCode} — ${phcName}` });
  await page.getByRole("button", { name: "Create counsellor" }).click();
  const counsellorTemporaryPassword = await page.getByTestId("temporary-password").textContent();
  expect(counsellorTemporaryPassword).toMatch(/^Temp-/);
  await selectOptionContaining(page.locator("#team-counsellor"), counsellorUsername);
  await page.getByRole("button", { name: "Add team member" }).click();
  await expect(page.getByRole("status")).toContainText("Team member added.");

  await page.getByLabel("Search by Santhana Siri ID or sequence number").fill("SL-WG-2026");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await page.getByRole("button", { name: /SL-WG-2026/ }).first().click();
  const assignmentSelect = page.locator("#couple-assignment-counsellor");
  const originalCounsellorId = await assignmentSelect.inputValue();
  await selectOptionContaining(assignmentSelect, counsellorUsername);
  await page.getByLabel("Assignment or reassignment reason").fill("Synthetic Session 06 reassignment check");
  await page.getByRole("button", { name: "Reassign counsellor" }).click();
  await page.getByRole("button", { name: "Confirm assignment" }).click();
  await expect(page.getByRole("status")).toContainText("Case assignment saved.");
  await page.getByLabel("Search name, username or counsellor ID").fill(counsellorUsername);
  const assignedCounsellorRow = page.getByRole("row").filter({ hasText: counsellorUsername });
  await assignedCounsellorRow.getByText("View cases").click();
  await expect(assignedCounsellorRow).toContainText("SL-WG-2026-000101-H");

  await assignmentSelect.selectOption(originalCounsellorId);
  await page.getByLabel("Assignment or reassignment reason").fill("Synthetic Session 06 restore check");
  await page.getByRole("button", { name: "Reassign counsellor" }).click();
  await page.getByRole("button", { name: "Confirm assignment" }).click();
  await expect(page.getByRole("status")).toContainText("Case assignment saved.");

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/");
  await page.goto("/login");
  await page.getByLabel("Username").fill(counsellorUsername);
  await page.getByLabel("Password").fill(counsellorTemporaryPassword!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/change-password$/);
  await page.getByLabel("Current password").fill(counsellorTemporaryPassword!);
  await page.getByLabel("New password").fill(counsellorPassword);
  await page.getByRole("button", { name: "Save new password" }).click();
  await expect(page.getByText("Your password was changed successfully.")).toBeVisible();
});
