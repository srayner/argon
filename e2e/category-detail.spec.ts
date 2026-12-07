import { test, expect } from "@playwright/test";
import { testGrid } from "./helpers/grid";
import { openDetail } from "./helpers/navigation";

testGrid({
  name: "properties",
  open: (page) => openDetail(page, "categories", "Screws"),
  scope: "properties-grid",
});

testGrid({
  name: "child categories",
  open: (page) => openDetail(page, "categories", "Mechanical"),
  scope: "child-categories-grid",
});

test("chosen catalogue columns and sort order show on the catalogue page", async ({
  page,
}) => {
  await openDetail(page, "categories", "Through Hole Resistors");
  const id = new URL(page.url()).pathname.split("/").pop();
  const saved = await page.request
    .get(`/api/categories/${id}`)
    .then((res) => res.json());
  const columns = page.locator('[data-e2e="catalogue-columns"]');
  const sort = page.locator('[data-e2e="catalogue-sort"]');

  try {
    await columns
      .getByRole("combobox", { name: "Add column" })
      .selectOption("Name");
    const moveNameUp = columns.getByRole("button", { name: "Move Name up" });
    while (await moveNameUp.isEnabled()) {
      await moveNameUp.click();
    }
    await columns
      .getByRole("button", { name: "Remove Pack Qty column" })
      .click();
    await sort
      .getByRole("combobox", { name: "Add sort key" })
      .selectOption("Resistance");
    await sort.getByRole("button", { name: "Resistance order" }).click();
    await expect(
      sort.getByRole("button", { name: "Resistance order" }),
    ).toHaveText("Z→A");
    await page.waitForLoadState("networkidle");

    await page.getByRole("link", { name: "View catalogue" }).click();
    const table = page.locator('[data-e2e="catalogue-table"]');
    const headers = table.getByRole("columnheader");
    await expect(headers.first()).toHaveText("Name");
    await expect(headers.nth(1)).toHaveText("Resistance");
    await expect(headers.last()).toHaveText("Qty");
    await expect(headers.filter({ hasText: "Pack Qty" })).toHaveCount(0);
    await expect(table.locator("tbody tr td:first-child")).toHaveText([
      "470 Ohm Resistor",
      "330 Ohm Resistor",
      "220 Ohm Resistor",
      "100 Ohm Resistor",
    ]);

    await table.getByRole("link", { name: "330 Ohm Resistor" }).click();
    await expect(
      page.getByRole("heading", { level: 1, name: "330 Ohm Resistor" }),
    ).toBeVisible();
  } finally {
    const res1 = await page.request.put(
      `/api/categories/${id}/catalogue-columns`,
      {
        data: {
          columns: (
            saved.catalogueColumns as {
              propertyId: string | null;
              productField: string | null;
            }[]
          ).map(({ propertyId, productField }) => ({
            propertyId,
            productField,
          })),
        },
      },
    );
    const res2 = await page.request.put(
      `/api/categories/${id}/catalogue-sort-keys`,
      {
        data: {
          sortKeys: (
            saved.catalogueSortKeys as {
              propertyId: string | null;
              productField: string | null;
              direction: string;
            }[]
          ).map(({ propertyId, productField, direction }) => ({
            propertyId,
            productField,
            direction,
          })),
        },
      },
    );
    expect(res1.ok() && res2.ok()).toBe(true);
  }
});
