import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PropertiesList from "@/components/properties/PropertiesList";
import { Property } from "@/types/entities";

const property = (id: string, name: string, extra: Partial<Property> = {}): Property => ({
  id,
  name,
  type: "STRING",
  units: null,
  unitPosition: "SUFFIX",
  categoryId: "screws",
  createdAt: "2025-01-01T00:00:00.000Z",
  updatedAt: "2025-01-01T00:00:00.000Z",
  ...extra,
});

const properties = [
  property("thread", "Thread", { type: "NUMERIC", units: "M", unitPosition: "PREFIX" }),
  property("length", "Length", { type: "NUMERIC", units: "mm" }),
  property("head", "Head Type"),
];

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const cells = (colId: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(".ag-row"))
    .sort((a, b) => Number(a.getAttribute("row-index")) - Number(b.getAttribute("row-index")))
    .map((row) => row.querySelector(`[col-id="${colId}"]`)!.textContent);

const show = async (onChange = vi.fn()) => {
  render(<PropertiesList properties={properties} onAddClicked={vi.fn()} onChange={onChange} />);
  await waitFor(() => expect(cells("name")).toHaveLength(properties.length));
};

describe("PropertiesList", () => {
  it("shows each property's type and units with the side they go", async () => {
    await show();

    expect(cells("name")).toEqual(["Thread", "Length", "Head Type"]);
    expect(cells("type")).toEqual(["Numeric", "Numeric", "String"]);
    expect(cells("units")).toEqual(["M (prefix)", "mm (suffix)", ""]);
  });

  it("deletes a property and reloads the category", async () => {
    const onChange = vi.fn();
    await show(onChange);

    await userEvent.click(screen.getByRole("button", { name: "Delete Length" }));

    await waitFor(() => expect(onChange).toHaveBeenCalledTimes(1));
    expect(fetchMock).toHaveBeenCalledWith("/api/properties/length", { method: "DELETE" });
  });

  it("says when a property couldn't be deleted", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 500 }));
    const onChange = vi.fn();
    await show(onChange);

    await userEvent.click(screen.getByRole("button", { name: "Delete Length" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't delete Length.");
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
