import { test, expect } from "@playwright/test";

test("the contents page leads to a category's catalogue", async ({ page }) => {
  await page.goto("/dashboard");
  await page.locator('[data-e2e="catalogue-link"]').click();

  const contents = page.locator('[data-e2e="catalogue-contents"]');
  await expect(contents.getByRole("link", { name: "Through Hole Resistors" })).toBeVisible();
  await expect(contents.getByText("washers")).toHaveCount(0);

  await contents.getByRole("link", { name: "Through Hole Resistors" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Through Hole Resistors" })).toBeVisible();
  await expect(page.locator('[data-e2e="catalogue-table"] tbody tr')).toHaveCount(4);
});

test("parts with no stock are highlighted and can be shown on their own", async ({ page }) => {
  await page.goto("/dashboard/catalogue");
  await page.locator('[data-e2e="catalogue-contents"]').getByRole("link", { name: "Mechanical" }).click();
  const table = page.locator('[data-e2e="catalogue-table"]');
  await expect(table.locator("tbody tr")).toHaveCount(7);

  await expect(table.locator("tbody tr[data-zero-stock]")).toHaveCount(3);

  await page.getByRole("checkbox", { name: "Show only zero stock" }).check();

  await expect(table.locator("tbody tr td:first-child")).toHaveText(["M3 Hex Nut", "M4 Hex Nut", "M4 Hex Nut"]);
});
