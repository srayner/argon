import { describe, it, expect } from "vitest";
import { addPropertySchema, updatePropertyCatalogueSchema } from "@/schemas";
import { errorsOf } from "./helpers";

describe("addPropertySchema", () => {
  it("accepts a name and a type", () => {
    expect(errorsOf(addPropertySchema, { name: "Length", type: "NUMBER" })).toEqual([]);
  });

  it("accepts units and unitPosition", () => {
    expect(
      errorsOf(addPropertySchema, {
        name: "Length",
        type: "NUMBER",
        units: "mm",
        unitPosition: "SUFFIX",
      })
    ).toEqual([]);
  });

  it("requires a name", () => {
    expect(errorsOf(addPropertySchema, { name: "", type: "STRING" })).toEqual([
      "name: Name is required.",
    ]);
  });

  it("requires a type", () => {
    expect(errorsOf(addPropertySchema, { name: "Length" })).toEqual(["type: Invalid input: expected string, received undefined"]);
  });

  it("does not restrict type to known property types", () => {
    expect(errorsOf(addPropertySchema, { name: "Length", type: "WHATEVER" })).toEqual([]);
  });
});

describe("updatePropertyCatalogueSchema", () => {
  it.each([
    [{ showInCatalogue: false }],
    [{ showInCatalogue: true }],
    [{ position: 0 }],
    [{ position: 7 }],
    [{ showInCatalogue: false, position: 2 }],
  ])("accepts %j", (input) => {
    expect(errorsOf(updatePropertyCatalogueSchema, input)).toEqual([]);
  });

  it("requires at least one change", () => {
    expect(errorsOf(updatePropertyCatalogueSchema, {})).toEqual(["(root): Nothing to update."]);
  });

  it("rejects a negative position", () => {
    expect(errorsOf(updatePropertyCatalogueSchema, { position: -1 })).toEqual([
      "position: Position cannot be negative.",
    ]);
  });

  it("rejects a fractional position", () => {
    expect(errorsOf(updatePropertyCatalogueSchema, { position: 1.5 })).toEqual([
      "position: Position must be a whole number.",
    ]);
  });

  it("rejects a position sent as text", () => {
    expect(errorsOf(updatePropertyCatalogueSchema, { position: "1" })).toEqual([
      "position: Position must be a number.",
    ]);
  });

  it("rejects showInCatalogue sent as text", () => {
    expect(errorsOf(updatePropertyCatalogueSchema, { showInCatalogue: "false" })).toEqual([
      "showInCatalogue: showInCatalogue must be true or false.",
    ]);
  });

  it("rejects fields other than showInCatalogue and position", () => {
    expect(errorsOf(updatePropertyCatalogueSchema, { position: 1, name: "Length" })).toEqual([
      '(root): Unrecognized key: "name"',
    ]);
  });
});
