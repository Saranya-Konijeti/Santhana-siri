import { expect, test } from "@playwright/test";

test("counsellors can add custom and catalogue investigations", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByLabel("Username").fill("synthetic.counsellor1");
  await page.getByLabel("Password").fill("SyntheticOnly!2026");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(
    page.getByRole("heading", { name: "Counsellor workspace" }),
  ).toBeVisible();

  await page.goto("/app/clinical-cases/SL-WG-2026-000101-H");
  await expect(
    page.getByRole("heading", {
      name: "Stage 2 — Clinical examination & basic investigations",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "A. General examination" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "B. Focused examination" }),
  ).toBeVisible();
  await expect(page.getByRole("row", { name: /CBC/ })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Clinical notes" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "D. Preliminary clinical assessment" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Other investigations" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: /Stage 3/ })).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: /Clinical classification/ }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: /Risk stratification/ }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: /Primary-care management plan/ }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: /Final case summary/ }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: /Doctor review and version comparison/ }),
  ).toHaveCount(0);
  const headings = await page.locator("h2, h3").allTextContents();
  const requestedOrder = [
    "Stage 2 — Clinical examination & basic investigations",
    "A. General examination",
    "B. Focused examination",
    "C. Basic investigation checklist",
    "Other investigations",
    "Clinical notes",
    "D. Preliminary clinical assessment",
  ];
  const headingPositions = requestedOrder.map((heading) =>
    headings.indexOf(heading),
  );
  expect(headingPositions.every((position) => position >= 0)).toBe(true);
  expect(headingPositions).toEqual([...headingPositions].sort((a, b) => a - b));

  const assessmentForm = page
    .locator("form")
    .filter({ has: page.locator('select[name="ovulatoryDysfunction"]') });
  const assessmentDropdowns = assessmentForm.locator("select");
  await expect(assessmentDropdowns).toHaveCount(10);
  for (const dropdown of await assessmentDropdowns.all()) {
    await expect(dropdown).toBeEnabled();
    await expect(dropdown.locator("option")).toHaveCount(3);
  }

  const ovulatoryAssessment = assessmentForm.locator(
    'select[name="ovulatoryDysfunction"]',
  );
  const ovulatoryFindings = assessmentForm.locator(
    'textarea[name="findingsByCause.ovulatoryDysfunction"]',
  );
  await ovulatoryAssessment.selectOption("SUSPECTED");
  await ovulatoryFindings.fill("Synthetic counsellor assessment");
  await assessmentForm.getByRole("button", { name: "Save section" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Saved to server" }),
  ).toBeVisible();
  await page.reload();
  await expect(ovulatoryAssessment).toHaveValue("SUSPECTED");
  await expect(ovulatoryFindings).toHaveValue(
    "Synthetic counsellor assessment",
  );

  const customButton = page.getByRole("button", { name: "Add custom test" });
  for (const width of [1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const bounds = await customButton.boundingBox();
    if (!bounds) throw new Error("Custom test button is not visible");
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(width);
  }

  const catalogue = page.getByLabel("Investigation catalogue");
  await expect(catalogue.locator("option").nth(1)).toBeAttached();
  await catalogue.selectOption({ index: 1 });
  await page
    .getByRole("button", { name: "Add selected catalogue test" })
    .click();

  const customName = page.getByLabel("Add a custom investigation");
  await customButton.click();
  await expect(page.getByRole("alert")).toContainText(
    "Enter an investigation name before adding it.",
  );
  await expect(customName).toBeFocused();
  await customName.fill("Synthetic custom investigation");
  await customButton.click();
  const customSection = page
    .locator("form.mt-5 fieldset")
    .filter({ hasText: "Synthetic custom investigation" });
  await expect(customSection.locator("legend")).toContainText(
    "Synthetic custom investigation",
  );
  await customSection
    .getByRole("button", { name: "Remove section" })
    .click();
  await expect(customSection).toHaveCount(0);
});
