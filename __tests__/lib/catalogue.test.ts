import { describe, it, expect } from "vitest";
import { buildCatalogue, CatalogueProduct, CatalogueProperty } from "@/lib/catalogue";
import { CatalogueColumn, CatalogueSortKey, ProductField } from "@/types/entities";

const properties: CatalogueProperty[] = [
  { id: "length", name: "Length", type: "NUMERIC", units: "mm", unitPosition: "SUFFIX" },
  { id: "head", name: "Head", type: "STRING", units: null, unitPosition: "SUFFIX" },
];

const product = (
  id: number,
  name: string,
  values: { length?: number; head?: string } = {},
  stock: number[] = [1],
  extra: Partial<CatalogueProduct> = {}
): CatalogueProduct => ({
  id,
  name,
  manufacturerPartNo: null,
  supplierPartNo: null,
  manufacturer: null,
  supplier: null,
  propertyValues: [
    ...(values.length !== undefined
      ? [{ propertyId: "length", valueString: null, valueNumeric: values.length }]
      : []),
    ...(values.head !== undefined
      ? [{ propertyId: "head", valueString: values.head, valueNumeric: null }]
      : []),
  ],
  stock: stock.map((qty) => ({ qty })),
  ...extra,
});

const prop = (propertyId: string): CatalogueColumn => ({ propertyId, productField: null });
const field = (productField: ProductField): CatalogueColumn => ({ propertyId: null, productField });
const key = (
  { propertyId, productField }: CatalogueColumn,
  direction: "ASC" | "DESC" = "ASC"
): CatalogueSortKey => ({ propertyId, productField, direction });

const build = (
  products: CatalogueProduct[],
  columns: CatalogueColumn[] = [prop("length")],
  sortKeys: CatalogueSortKey[] = []
) => buildCatalogue({ properties, columns, sortKeys, products });

const names = (catalogue: ReturnType<typeof build>, products: CatalogueProduct[]) =>
  catalogue.rows.map((row) => products.find((p) => p.id === row.id)!.name);

describe("buildCatalogue columns", () => {
  it("labels property columns with the property's name and fields with their own", () => {
    const catalogue = build([], [field("MANUFACTURER_PART_NO"), prop("head"), prop("length")]);

    expect(catalogue.columns).toEqual([
      { key: "field:MANUFACTURER_PART_NO", label: "Manufacturer part no" },
      { key: "property:head", label: "Head" },
      { key: "property:length", label: "Length" },
    ]);
  });

  it("shows Name when no columns are chosen", () => {
    const catalogue = build([product(1, "M3 x 10")], []);

    expect(catalogue.columns).toEqual([{ key: "field:NAME", label: "Name" }]);
    expect(catalogue.rows[0].cells).toEqual({ "field:NAME": "M3 x 10" });
  });

  it("fills product fields from the product, blank when missing", () => {
    const catalogue = build(
      [
        product(1, "Chip", {}, [1], {
          manufacturer: { name: "TI" },
          manufacturerPartNo: "SN74HC00N",
          supplier: null,
          supplierPartNo: null,
        }),
      ],
      [field("NAME"), field("MANUFACTURER"), field("MANUFACTURER_PART_NO"), field("SUPPLIER"), field("SUPPLIER_PART_NO")]
    );

    expect(catalogue.rows[0].cells).toEqual({
      "field:NAME": "Chip",
      "field:MANUFACTURER": "TI",
      "field:MANUFACTURER_PART_NO": "SN74HC00N",
      "field:SUPPLIER": "",
      "field:SUPPLIER_PART_NO": "",
    });
  });

  it("formats property values with their units, blank when the product has none", () => {
    const catalogue = build(
      [product(1, "a", { length: 10, head: "Pan" }), product(2, "b")],
      [prop("length"), prop("head")]
    );

    expect(catalogue.rows.map((row) => row.cells)).toEqual([
      { "property:length": "10mm", "property:head": "Pan" },
      { "property:length": "", "property:head": "" },
    ]);
  });

  it("totals a product's stock across locations, 0 with none", () => {
    const catalogue = build([product(1, "a", { length: 1 }, [3, 4]), product(2, "b", { length: 2 }, [])]);

    expect(catalogue.rows.map((row) => row.qty)).toEqual([7, 0]);
  });
});

describe("buildCatalogue sorting", () => {
  it("sorts by the first column A→Z when no sort keys are set", () => {
    const products = [product(1, "b", { head: "Pan" }), product(2, "a", { head: "Csk" })];

    expect(names(build(products, [prop("head"), prop("length")]), products)).toEqual(["a", "b"]);
  });

  it("sorts numeric properties by number, not text", () => {
    const products = [
      product(1, "twelve", { length: 12 }),
      product(2, "six", { length: 6 }),
      product(3, "ten", { length: 10 }),
    ];

    expect(names(build(products), products)).toEqual(["six", "ten", "twelve"]);
  });

  it("sorts text without regard to case", () => {
    const products = [product(1, "x", { head: "pan" }), product(2, "y", { head: "Csk" })];

    expect(names(build(products, [prop("head")]), products)).toEqual(["y", "x"]);
  });

  it("uses later keys to break ties, each in its own direction", () => {
    const products = [
      product(1, "pan 6", { head: "Pan", length: 6 }),
      product(2, "csk 6", { head: "Csk", length: 6 }),
      product(3, "pan 10", { head: "Pan", length: 10 }),
      product(4, "csk 10", { head: "Csk", length: 10 }),
    ];

    const catalogue = build(products, [prop("length")], [key(prop("head")), key(prop("length"), "DESC")]);

    expect(names(catalogue, products)).toEqual(["csk 10", "csk 6", "pan 10", "pan 6"]);
  });

  it("can sort by a property that isn't a column", () => {
    const products = [product(1, "a", { head: "Pan" }), product(2, "b", { head: "Csk" })];

    expect(names(build(products, [field("NAME")], [key(prop("head"))]), products)).toEqual(["b", "a"]);
  });

  it.each(["ASC", "DESC"] as const)("lists products missing the value last when sorting %s", (direction) => {
    const products = [product(1, "none"), product(2, "six", { length: 6 }), product(3, "ten", { length: 10 })];

    const catalogue = build(products, [prop("length")], [key(prop("length"), direction)]);

    expect(names(catalogue, products).at(-1)).toBe("none");
  });

  it("falls back to name, then id, when every key ties", () => {
    const products = [product(3, "b"), product(2, "a"), product(1, "a")];

    expect(build(products).rows.map((row) => row.id)).toEqual([1, 2, 3]);
  });
});
