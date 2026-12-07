import { describe, it, expect } from "vitest";
import { buildContents, ContentsCategory } from "@/lib/catalogue-contents";

const category = (id: string, parentId: string | null, productCount: number): ContentsCategory => ({
  id,
  name: id,
  parentId,
  productCount,
});

const shape = (entries: ReturnType<typeof buildContents>): unknown =>
  entries.map((entry) => [entry.name, entry.productCount, shape(entry.children)]);

describe("buildContents", () => {
  it("nests categories under their parents", () => {
    const contents = buildContents([
      category("Electronic", null, 0),
      category("Resistors", "Electronic", 4),
    ]);

    expect(shape(contents)).toEqual([["Electronic", 0, [["Resistors", 4, []]]]]);
  });

  it("leaves out categories with no products anywhere below them", () => {
    const contents = buildContents([
      category("Electronic", null, 0),
      category("Diodes", "Electronic", 0),
      category("LEDs", "Diodes", 0),
      category("Resistors", "Electronic", 2),
      category("washers", null, 0),
    ]);

    expect(shape(contents)).toEqual([["Electronic", 0, [["Resistors", 2, []]]]]);
  });

  it("keeps an empty parent of a category with products", () => {
    const contents = buildContents([category("Mechanical", null, 0), category("Screws", "Mechanical", 1)]);

    expect(contents.map((entry) => entry.name)).toEqual(["Mechanical"]);
  });

  it("orders each level by name, ignoring case", () => {
    const contents = buildContents([
      category("tools", null, 1),
      category("Cable", null, 1),
      category("adhesives", null, 1),
    ]);

    expect(contents.map((entry) => entry.name)).toEqual(["adhesives", "Cable", "tools"]);
  });
});
