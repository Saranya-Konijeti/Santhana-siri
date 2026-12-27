import { expect, test } from "@playwright/test";

async function loginAsCounsellor(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.getByLabel("Username").fill("synthetic.counsellor1");
  await page.getByLabel("Password").fill("SyntheticOnly!2026");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(
    page.getByRole("heading", { name: "Counsellor workspace" }),
  ).toBeVisible();
}

test("counsellor autosaves and reloads the five case-history steps", async ({
  page,
}) => {
  const suffix = Date.now().toString();
  await loginAsCounsellor(page);
  await page.getByRole("link", { name: "Register couple" }).click();
  await page.getByLabel("Shared contact number").fill(`98765${suffix.slice(-5)}`);
  await page
    .getByLabel("Full name", { exact: true })
    .nth(0)
    .fill(`Synthetic Female ${suffix}`);
  await page.getByLabel("Age in completed years").nth(0).fill("29");
  await page
    .getByLabel("Full name", { exact: true })
    .nth(1)
    .fill(`Synthetic Male ${suffix}`);
  await page.getByLabel("Age in completed years").nth(1).fill("32");
  await page.getByLabel("Address").fill(`Synthetic test address ${suffix}`);
  await page.locator('[name="femaleOccupation"]').fill("Synthetic occupation");
  await page.locator('[name="maleOccupation"]').fill("Synthetic occupation");
  await page.locator('[name="dateOfMarriage"]').fill("2023-06-15");
  await page.locator('[name="cohabitationStartDate"]').fill("2023-07-20");
  await page
    .getByLabel(
      "The female partner has consented to programme registration and creation of an individual account.",
    )
    .check();
  await page
    .getByLabel(
      "The male partner has consented to programme registration and creation of an individual account.",
    )
    .check();
  const villageSelect = page.locator('[name="villageId"]');
  await expect(villageSelect.locator("option").nth(1)).toBeAttached();
  const villageId = await villageSelect.locator("option").nth(1).getAttribute("value");
  await villageSelect.selectOption(villageId!);
  await page.getByRole("button", { name: "Check for possible duplicate" }).click();
  await expect(page.getByRole("status")).toContainText("No possible duplicate found");
  await page.getByRole("button", { name: "Register couple" }).click();
  await expect(
    page.getByRole("heading", { name: "One-time account credential slip" }),
  ).toBeVisible();
  const coupleId = await page.locator(".credential-slip code").first().textContent();
  expect(coupleId).toMatch(/^SL-WG-/);

  await page.getByRole("button", { name: "View my couples" }).click();
  await page.getByLabel("Search ID or partner name").fill(coupleId!);
  await expect(page.getByRole("cell", { name: coupleId! })).toBeVisible();
  await page.getByRole("link", { name: "View overview" }).click();
  await page.getByRole("link", { name: "Open case history" }).click();
  await expect(page.getByRole("heading", { name: "Presenting complaint" })).toBeVisible();

  await page
    .getByLabel("Primary reason for consultation")
    .fill("Synthetic history autosave check");
  await page.getByLabel("Unable to conceive").selectOption("YES");
  await page.getByRole("button", { name: "Next step" }).click();
  await expect(page.getByRole("heading", { name: "Female history" })).toBeVisible();
  const femaleForm = page.locator("#history-femaleHistory");
  await femaleForm.getByLabel("Age at menarche").fill("12");
  await femaleForm.getByLabel("Cycle interval in days").fill("28");
  await femaleForm.getByRole("button", { name: "Add pregnancy record" }).click();
  const pregnancy = femaleForm.locator("[data-obstetric-row]");
  await pregnancy.locator('[data-field="year"]').fill("2020");
  await pregnancy.locator('[data-field="outcome"]').fill("Live birth");
  await pregnancy.locator('[data-field="modeOfDelivery"]').fill("Vaginal");
  await pregnancy
    .locator('[data-field="additionalDetails"]')
    .fill("Synthetic obstetric details");
  await page.getByRole("button", { name: "Next step" }).click();

  await expect(page.getByRole("heading", { name: "Male history" })).toBeVisible();
  const maleForm = page.locator("#history-maleHistory");
  await maleForm.getByLabel("Regular medication").fill("Synthetic medication history");
  await maleForm.getByLabel("Diabetes mellitus").selectOption("NO");
  await page.getByRole("button", { name: "Next step" }).click();

  await expect(
    page.getByRole("heading", { name: "Sexual and couple history" }),
  ).toBeVisible();
  const sexualForm = page.locator("#history-sexualHistory");
  await sexualForm
    .getByLabel(
      "The female partner agrees to discuss and record this sexual history.",
    )
    .check();
  await expect(
    page.getByText(
      "Both partners must agree before sexual history can be entered or saved.",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(
    sexualForm.getByLabel("Female partner private notes"),
  ).toBeDisabled();
  await sexualForm
    .getByLabel(
      "The male partner agrees to discuss and record this sexual history.",
    )
    .check();
  await expect(
    sexualForm.getByLabel("Female partner private notes"),
  ).toBeEnabled();
  await sexualForm
    .getByLabel("Female partner private notes")
    .fill("Synthetic encrypted note");
  await page.getByRole("button", { name: "Next step" }).click();

  await expect(
    page.getByRole("heading", { name: "Lifestyle and family" }),
  ).toBeVisible();
  const lifestyleForm = page.locator("#history-lifestyleHistory");
  await lifestyleForm
    .locator('[name="female.psychosocialHistory"]')
    .fill("Synthetic female lifestyle history");
  await lifestyleForm.locator('[name="male.financialConcerns"]').fill(
    "Synthetic male financial concern",
  );
  await expect(page.getByText("Saved to server")).toBeVisible();

  await page.reload();
  await expect(page.getByRole("heading", { name: "Presenting complaint" })).toBeVisible();
  await expect(page.getByLabel("Primary reason for consultation")).toHaveValue(
    "Synthetic history autosave check",
  );
  await expect(femaleForm.getByLabel("Age at menarche")).toHaveValue("12");
  await expect(
    femaleForm.locator('[data-field="additionalDetails"]'),
  ).toHaveValue("Synthetic obstetric details");
  await expect(maleForm.getByLabel("Regular medication")).toHaveValue(
    "Synthetic medication history",
  );
  await expect(
    sexualForm.getByLabel("Female partner private notes"),
  ).toHaveValue("Synthetic encrypted note");
  await expect(
    lifestyleForm.locator('[name="female.psychosocialHistory"]'),
  ).toHaveValue("Synthetic female lifestyle history");
});
