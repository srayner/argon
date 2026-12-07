import { test, expect, Page } from "@playwright/test";
import { getColumnValues, testGrid } from "./helpers/grid";
import { openDetail } from "./helpers/navigation";

testGrid({
  name: "child categories",
  open: (page) => openDetail(page, "categories", "Mechanical"),
  scope: "child-categories-grid",
});

test("catalogue column choices persist after a reload", async ({ page }) => {
  await openDetail(page, "categories", "Connectors");
  const card = page.locator('[data-e2e="properties-grid"]');
  const names = () => getColumnValues(card, "name");
  const original = await page.request
    .get(page.url().replace("/dashboard/", "/api/"))
    .then((res) => res.json())
    .then((category) => category.properties as { id: string; name: string }[]);
  expect(original.map((p) => p.name)).toEqual(["Connector Type", "Material"]);

  try {
    await card.getByRole("checkbox", { name: "Show Connector Type in catalogue" }).click();
    await expect(card.getByRole("checkbox", { name: "Show Connector Type in catalogue" })).not.toBeChecked();
    await card.getByRole("button", { name: "Move Material up" }).click();
    await expect.poll(names).toEqual(["Material", "Connector Type"]);

    await page.reload();

    await expect.poll(names).toEqual(["Material", "Connector Type"]);
    await expect(card.getByRole("checkbox", { name: "Show Connector Type in catalogue" })).not.toBeChecked();
    await expect(card.getByRole("checkbox", { name: "Show Material in catalogue" })).toBeChecked();
    await expect(card.getByRole("button", { name: "Move Material up" })).toBeDisabled();
    await expect(card.getByRole("button", { name: "Move Connector Type down" })).toBeDisabled();
  } finally {
    await restore(page, original);
  }
});

async function restore(page: Page, properties: { id: string }[]) {
  for (const [position, property] of properties.entries()) {
    const res = await page.request.put(`/api/properties/${property.id}`, {
      data: { position, showInCatalogue: true },
    });
    expect(res.ok()).toBe(true);
  }
}
