import { expect, test } from "@playwright/test";

const accounts = [
  { role: "ADMIN", username: "synthetic.admin", label: "Administrator" },
  { role: "DOCTOR", username: "synthetic.doctor1", label: "Doctor" },
  { role: "COUNSELLOR", username: "synthetic.counsellor1", label: "Counsellor" },
  { role: "COUPLE", username: "synthetic.couple001", label: "Couple" },
];

for (const account of accounts) {
  test(`${account.role} workspace is keyboard-accessible and responsive`, async ({ page }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/login");
    await page.getByLabel("Username").fill(account.username);
    await page.getByLabel("Password").fill("SyntheticOnly!2026");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/app$/);
    await expect(
      page.getByRole("heading", { name: `${account.label} workspace` }),
    ).toBeVisible();
    await expect(page.getByRole("main")).toBeVisible();

    const unnamedButtons = await page.locator("button").evaluateAll((buttons) =>
      buttons
        .filter(
          (button) =>
            !button.getAttribute("aria-label") &&
            !button.getAttribute("aria-labelledby") &&
            !button.getAttribute("title") &&
            !button.textContent?.trim(),
        )
        .map((button) => button.outerHTML),
    );
    const unnamedFields = await page
      .locator('input:not([type="hidden"]), select, textarea')
      .evaluateAll((fields) =>
        fields
          .filter(
            (field) =>
              !field.getAttribute("aria-label") &&
              !field.getAttribute("aria-labelledby") &&
              !field.getAttribute("title") &&
              !(
                (field instanceof HTMLInputElement ||
                  field instanceof HTMLSelectElement ||
                  field instanceof HTMLTextAreaElement) &&
                field.labels?.length
              ),
          )
          .map((field) => field.outerHTML),
      );
    expect(unnamedButtons).toEqual([]);
    expect(unnamedFields).toEqual([]);

    for (const width of [360, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.mouse.move(width - 2, 898);
      await page.waitForTimeout(200);
      const dimensions = await page.evaluate(() => ({
        documentWidth: document.documentElement.scrollWidth,
        viewportWidth: window.innerWidth,
      }));
      const overflowingElements = dimensions.documentWidth > dimensions.viewportWidth
        ? await page.locator("body *").evaluateAll((elements) =>
            elements
              .map((element) => {
                const bounds = element.getBoundingClientRect();
                return {
                  tag: element.tagName,
                  className: element.getAttribute("class"),
                  right: Math.round(bounds.right),
                  width: Math.round(bounds.width),
                  scrollWidth: element.scrollWidth,
                  text: element.textContent?.trim().slice(0, 80),
                  parents: [element.parentElement, element.parentElement?.parentElement]
                    .filter((parent): parent is HTMLElement => Boolean(parent))
                    .map((parent) => {
                      const parentBounds = parent.getBoundingClientRect();
                      return {
                        tag: parent.tagName,
                        className: parent.getAttribute("class"),
                        right: Math.round(parentBounds.right),
                        width: Math.round(parentBounds.width),
                      };
                    }),
                };
              })
              .filter((element) => element.right > window.innerWidth + 1)
              .slice(0, 12),
          )
        : [];
      expect(
        dimensions.documentWidth,
        `${account.role} overflows horizontally at ${width}px: ${JSON.stringify(overflowingElements)}`,
      ).toBeLessThanOrEqual(dimensions.viewportWidth);
    }

    await page.keyboard.press("Tab");
    const focusedElement = await page.evaluate(() =>
      document.activeElement?.tagName.toLowerCase(),
    );
    expect(focusedElement).not.toBe("body");
    expect(pageErrors).toEqual([]);
  });
}
