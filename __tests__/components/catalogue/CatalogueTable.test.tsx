import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CatalogueTable from "@/components/catalogue/CatalogueTable";
import { Catalogue } from "@/lib/catalogue";

const catalogue: Catalogue = {
  columns: [
    { key: "property:length", label: "Length" },
    { key: "property:head", label: "Head" },
  ],
  rows: [
    { id: 1, qty: 12, cells: { "property:length": "6mm", "property:head": "Pan" } },
    { id: 2, qty: 0, cells: { "property:length": "10mm", "property:head": "Pan" } },
    { id: 3, qty: 3, cells: { "property:length": "", "property:head": "Csk" } },
  ],
};

const bodyRows = () => within(screen.getByRole("table")).getAllByRole("row").slice(1);

describe("CatalogueTable", () => {
  it("shows the columns in order, then Qty", () => {
    render(<CatalogueTable catalogue={catalogue} />);

    expect(screen.getAllByRole("columnheader").map((th) => th.textContent)).toEqual([
      "Length",
      "Head",
      "Qty",
    ]);
    expect(bodyRows().map((row) => row.textContent)).toEqual(["6mmPan12", "10mmPan0", "—Csk3"]);
  });

  it("links each row's first cell to its product", () => {
    render(<CatalogueTable catalogue={catalogue} />);

    expect(screen.getByRole("link", { name: "6mm" })).toHaveAttribute("href", "/dashboard/products/1");
    expect(screen.getByRole("link", { name: "—" })).toHaveAttribute("href", "/dashboard/products/3");
  });

  it("marks a zero quantity with a red badge and leaves the rest of the row plain", () => {
    render(<CatalogueTable catalogue={catalogue} />);

    expect(bodyRows().map((row) => row.hasAttribute("data-zero-stock"))).toEqual([false, true, false]);
    const zeroRow = bodyRows()[1];
    expect(zeroRow.className).not.toMatch(/red/);
    expect(within(zeroRow).getByText("0")).toHaveClass("bg-red-600");
    expect(within(bodyRows()[0]).getByText("12").className).not.toMatch(/red/);
  });

  it("puts the zero stock filter after the table", () => {
    render(<CatalogueTable catalogue={catalogue} />);

    const table = screen.getByRole("table");
    const filter = screen.getByRole("checkbox", { name: "Show only zero stock" });
    expect(table.compareDocumentPosition(filter) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("can show only the parts with no stock", async () => {
    render(<CatalogueTable catalogue={catalogue} />);

    await userEvent.click(screen.getByRole("checkbox", { name: "Show only zero stock" }));

    expect(bodyRows().map((row) => row.textContent)).toEqual(["10mmPan0"]);
  });

  it("says so when every part is in stock and only zero stock is shown", async () => {
    render(<CatalogueTable catalogue={{ ...catalogue, rows: [catalogue.rows[0]] }} />);

    await userEvent.click(screen.getByRole("checkbox", { name: "Show only zero stock" }));

    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getByText("Every part is in stock.")).toBeInTheDocument();
  });

  it("says when the category has no products", () => {
    render(<CatalogueTable catalogue={{ ...catalogue, rows: [] }} />);

    expect(screen.getByText("There are no products in this category.")).toBeInTheDocument();
  });
});
