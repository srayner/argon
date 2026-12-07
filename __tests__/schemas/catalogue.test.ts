import { describe, it, expect } from "vitest";
import { catalogueColumnsSchema, catalogueSortKeysSchema } from "@/schemas";
import { errorsOf } from "./helpers";

describe("catalogueColumnsSchema", () => {
  it("accepts properties and product fields in any order", () => {
    expect(
      errorsOf(catalogueColumnsSchema, {
        columns: [{ productField: "MANUFACTURER_PART_NO" }, { propertyId: "length" }],
      })
    ).toEqual([]);
  });

  it("accepts no columns", () => {
    expect(errorsOf(catalogueColumnsSchema, { columns: [] })).toEqual([]);
  });

  it("rejects a column with both a property and a field", () => {
    expect(
      errorsOf(catalogueColumnsSchema, { columns: [{ propertyId: "length", productField: "NAME" }] })
    ).toEqual(["columns.0: Give either a property or a product field."]);
  });

  it("rejects a column with neither", () => {
    expect(
      errorsOf(catalogueColumnsSchema, { columns: [{ propertyId: null, productField: null }] })
    ).toEqual(["columns.0: Give either a property or a product field."]);
  });

  it("rejects an unknown product field", () => {
    expect(errorsOf(catalogueColumnsSchema, { columns: [{ productField: "COST" }] })).toEqual([
      expect.stringMatching(/^columns\.0\.productField: /),
    ]);
  });

  it("rejects the same column twice", () => {
    expect(
      errorsOf(catalogueColumnsSchema, {
        columns: [
          { propertyId: "length" },
          { productField: "NAME" },
          { propertyId: "length" },
        ],
      })
    ).toEqual(["columns: A column can only be added once."]);
  });
});

describe("catalogueSortKeysSchema", () => {
  it("accepts keys with a direction", () => {
    expect(
      errorsOf(catalogueSortKeysSchema, {
        sortKeys: [
          { propertyId: "head", direction: "ASC" },
          { productField: "NAME", direction: "DESC" },
        ],
      })
    ).toEqual([]);
  });

  it("requires a direction of ASC or DESC", () => {
    expect(
      errorsOf(catalogueSortKeysSchema, { sortKeys: [{ propertyId: "head", direction: "UP" }] })
    ).toEqual([expect.stringMatching(/^sortKeys\.0\.direction: /)]);
  });

  it("rejects the same key twice, even in different directions", () => {
    expect(
      errorsOf(catalogueSortKeysSchema, {
        sortKeys: [
          { productField: "NAME", direction: "ASC" },
          { productField: "NAME", direction: "DESC" },
        ],
      })
    ).toEqual(["sortKeys: A sort key can only be added once."]);
  });

  it("rejects a key with neither a property nor a field", () => {
    expect(errorsOf(catalogueSortKeysSchema, { sortKeys: [{ direction: "ASC" }] })).toEqual([
      "sortKeys.0: Give either a property or a product field.",
    ]);
  });
});
