import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CatalogueCard from "@/components/catalogue/CatalogueCard";
import { CatalogueColumn, CatalogueSortKey } from "@/types/entities";
import { fetchMock, holdResponses, properties, sentBodies } from "./helpers";

const columns: CatalogueColumn[] = [
  { propertyId: "length", productField: null },
  { propertyId: null, productField: "MANUFACTURER_PART_NO" },
];

const sortKeys: CatalogueSortKey[] = [
  { propertyId: "head", productField: null, direction: "ASC" },
  { propertyId: "length", productField: null, direction: "DESC" },
];

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const show = ({ onChange = vi.fn(), cols = columns, keys = sortKeys } = {}) =>
  render(
    <CatalogueCard
      categoryId="screws"
      properties={properties}
      columns={cols}
      sortKeys={keys}
      onChange={onChange}
    />
  );

const columnSection = () => document.querySelector('[data-e2e="catalogue-columns"]') as HTMLElement;
const sortSection = () => document.querySelector('[data-e2e="catalogue-sort"]') as HTMLElement;

const columnRows = () =>
  within(columnSection())
    .queryAllByRole("listitem")
    .map((item) => item.textContent);

const offered = (name: string) =>
  Array.from((screen.getByRole("combobox", { name }) as HTMLSelectElement).options).map(
    (option) => option.textContent
  );

const sent = (url: string) =>
  sentBodies().filter(([sentUrl]) => sentUrl === url).map(([, body]) => body);

describe("CatalogueCard columns", () => {
  it("lists only the added columns, in order", () => {
    show();

    expect(columnRows()).toEqual(["Length", "Manufacturer part no"]);
  });

  it("explains the default when no columns have been added", () => {
    show({ cols: [] });

    expect(columnRows()).toEqual([]);
    expect(screen.getByText("No columns yet, so the catalogue shows Name.")).toBeInTheDocument();
  });

  it("offers every field and property that isn't already a column", () => {
    show();

    expect(offered("Add column")).toEqual([
      "Add column…",
      "Name",
      "Manufacturer",
      "Supplier",
      "Supplier part no",
      "Head Type",
    ]);
  });

  it("doesn't move the first column up or the last one down", () => {
    show();

    const section = within(columnSection());
    expect(section.getByRole("button", { name: "Move Length up" })).toBeDisabled();
    expect(section.getByRole("button", { name: "Move Length down" })).toBeEnabled();
    expect(section.getByRole("button", { name: "Move Manufacturer part no down" })).toBeDisabled();
  });

  it("adds a column at the end and saves the list", async () => {
    const server = holdResponses();
    const onChange = vi.fn();
    show({ onChange });

    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Add column" }), "Head Type");

    expect(columnRows()).toEqual(["Length", "Manufacturer part no", "Head Type"]);
    server.answer(200);
    await waitFor(() => expect(onChange).toHaveBeenCalledTimes(1));
    expect(sent("/api/categories/screws/catalogue-columns")).toEqual([
      {
        columns: [
          { propertyId: "length", productField: null },
          { propertyId: null, productField: "MANUFACTURER_PART_NO" },
          { propertyId: "head", productField: null },
        ],
      },
    ]);
  });

  it("moves and removes columns", async () => {
    holdResponses();
    show();

    await userEvent.click(
      within(columnSection()).getByRole("button", { name: "Move Manufacturer part no up" })
    );
    await userEvent.click(screen.getByRole("button", { name: "Remove Length column" }));

    expect(columnRows()).toEqual(["Manufacturer part no"]);
  });

  it("sends only the latest list after a quick run of changes, then reloads once", async () => {
    const server = holdResponses();
    const onChange = vi.fn();
    show({ onChange });

    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Add column" }), "Name");
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Add column" }), "Supplier");
    await userEvent.click(screen.getByRole("button", { name: "Remove Length column" }));
    server.answer(200);
    await waitFor(() => expect(server.count()).toBe(1));
    server.answer(200);

    await waitFor(() => expect(onChange).toHaveBeenCalledTimes(1));
    const bodies = sent("/api/categories/screws/catalogue-columns");
    expect(bodies).toHaveLength(2);
    expect(bodies[1]).toEqual({
      columns: [
        { propertyId: null, productField: "MANUFACTURER_PART_NO" },
        { propertyId: null, productField: "NAME" },
        { propertyId: null, productField: "SUPPLIER" },
      ],
    });
  });

  it("still saves a change made while the category reloads after a save", async () => {
    const server = holdResponses();
    let reloaded = () => {};
    const onChange = vi.fn(() => new Promise<void>((resolve) => (reloaded = resolve)));
    show({ onChange });

    await userEvent.click(screen.getByRole("button", { name: "Remove Length column" }));
    server.answer(200);
    await waitFor(() => expect(onChange).toHaveBeenCalledTimes(1));
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Add column" }), "Name");
    reloaded();

    await waitFor(() => expect(server.count()).toBe(1));
    server.answer(200);
    await waitFor(() => expect(onChange).toHaveBeenCalledTimes(2));
    reloaded();
    expect(sent("/api/categories/screws/catalogue-columns").at(-1)).toEqual({
      columns: [
        { propertyId: null, productField: "MANUFACTURER_PART_NO" },
        { propertyId: null, productField: "NAME" },
      ],
    });
  });

  it("goes back to the saved columns and says so when a save fails", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 500 }));
    const onChange = vi.fn();
    show({ onChange });

    await userEvent.click(screen.getByRole("button", { name: "Remove Length column" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't save the change. It has been undone."
    );
    await waitFor(() => expect(columnRows()).toEqual(["Length", "Manufacturer part no"]));
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});

describe("CatalogueCard sort order", () => {
  it("lists the sort keys in order with their directions", () => {
    show();

    expect(within(sortSection()).getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Head TypeA→Z",
      "LengthZ→A",
    ]);
  });

  it("explains the default when there are no sort keys", () => {
    show({ keys: [] });

    expect(screen.getByText("By the first column, A→Z.")).toBeInTheDocument();
  });

  it("offers only fields and properties that aren't already keys", () => {
    show();

    expect(offered("Add sort key")).toEqual([
      "Add sort key…",
      "Name",
      "Manufacturer",
      "Manufacturer part no",
      "Supplier",
      "Supplier part no",
    ]);
  });

  it("adds a key at the end, A→Z", async () => {
    show();

    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Add sort key" }), "Name");

    await waitFor(() =>
      expect(sent("/api/categories/screws/catalogue-sort-keys").at(-1)).toEqual({
        sortKeys: [
          { propertyId: "head", productField: null, direction: "ASC" },
          { propertyId: "length", productField: null, direction: "DESC" },
          { propertyId: null, productField: "NAME", direction: "ASC" },
        ],
      })
    );
  });

  it("switches a key's direction", async () => {
    holdResponses();
    show();

    await userEvent.click(screen.getByRole("button", { name: "Length order" }));

    expect(screen.getByRole("button", { name: "Length order" })).toHaveTextContent("A→Z");
    expect(sent("/api/categories/screws/catalogue-sort-keys")[0].sortKeys[1].direction).toBe("ASC");
  });

  it("moves and removes keys", async () => {
    show();

    await userEvent.click(within(sortSection()).getByRole("button", { name: "Move Length up" }));
    await userEvent.click(screen.getByRole("button", { name: "Remove Head Type sort key" }));

    await waitFor(() =>
      expect(sent("/api/categories/screws/catalogue-sort-keys").at(-1)).toEqual({
        sortKeys: [{ propertyId: "length", productField: null, direction: "DESC" }],
      })
    );
  });
});
