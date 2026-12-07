import formatPropertyValue from "@/lib/value-formatter";
import {
  CatalogueColumn,
  CatalogueRef,
  CatalogueSortKey,
  ProductField,
  PropertyType,
  PropertyValue,
  UnitPosition,
} from "@/types/entities";

export const PRODUCT_FIELD_LABELS: Record<ProductField, string> = {
  NAME: "Name",
  MANUFACTURER: "Manufacturer",
  MANUFACTURER_PART_NO: "Manufacturer part no",
  SUPPLIER: "Supplier",
  SUPPLIER_PART_NO: "Supplier part no",
};

export type CatalogueProperty = {
  id: string;
  name: string;
  type: PropertyType;
  units: string | null;
  unitPosition: UnitPosition;
};

export type CatalogueProduct = {
  id: number;
  name: string;
  manufacturerPartNo: string | null;
  supplierPartNo: string | null;
  manufacturer: { name: string } | null;
  supplier: { name: string } | null;
  propertyValues: { propertyId: string; valueString: string | null; valueNumeric: number | null }[];
  stock: { qty: number }[];
};

export type CatalogueRow = {
  id: number;
  qty: number;
  cells: Record<string, string>;
};

export type Catalogue = {
  columns: { key: string; label: string }[];
  rows: CatalogueRow[];
};

type Cell = { text: string; sort: string | number | null };

export const columnKey = (column: CatalogueRef) =>
  column.propertyId ? `property:${column.propertyId}` : `field:${column.productField}`;

const fieldText = (product: CatalogueProduct, field: ProductField): string => {
  switch (field) {
    case "NAME":
      return product.name;
    case "MANUFACTURER":
      return product.manufacturer?.name ?? "";
    case "MANUFACTURER_PART_NO":
      return product.manufacturerPartNo ?? "";
    case "SUPPLIER":
      return product.supplier?.name ?? "";
    case "SUPPLIER_PART_NO":
      return product.supplierPartNo ?? "";
  }
};

const cellOf = (
  product: CatalogueProduct,
  column: CatalogueRef,
  properties: Map<string, CatalogueProperty>
): Cell => {
  if (column.productField) {
    const text = fieldText(product, column.productField);
    return { text, sort: text === "" ? null : text };
  }
  const property = properties.get(column.propertyId!);
  const value = product.propertyValues.find((pv) => pv.propertyId === column.propertyId);
  if (!property || !value) {
    return { text: "", sort: null };
  }
  if (property.type === "STRING") {
    const text = value.valueString ?? "";
    return { text, sort: text === "" ? null : text };
  }
  if (value.valueNumeric === null) {
    return { text: "", sort: null };
  }
  const text = formatPropertyValue({ ...value, property } as unknown as PropertyValue);
  return { text, sort: value.valueNumeric };
};

export const compareCells = (a: Cell["sort"], b: Cell["sort"]): number => {
  if (typeof a === "number" && typeof b === "number") {
    return a - b;
  }
  return String(a).localeCompare(String(b), "en", { sensitivity: "base" });
};

export const columnLabel = (
  column: CatalogueRef,
  properties: Map<string, CatalogueProperty>
) =>
  column.productField
    ? PRODUCT_FIELD_LABELS[column.productField]
    : properties.get(column.propertyId!)?.name ?? "";

export const buildCatalogue = ({
  properties,
  columns,
  sortKeys,
  products,
}: {
  properties: CatalogueProperty[];
  columns: CatalogueColumn[];
  sortKeys: CatalogueSortKey[];
  products: CatalogueProduct[];
}): Catalogue => {
  const byId = new Map(properties.map((property) => [property.id, property]));
  const shown: CatalogueRef[] =
    columns.length > 0 ? columns : [{ propertyId: null, productField: "NAME" }];
  const keys: CatalogueSortKey[] =
    sortKeys.length > 0 ? sortKeys : [{ ...shown[0], direction: "ASC" }];

  const rows = products.map((product) => ({
    row: {
      id: product.id,
      qty: product.stock.reduce((total, stock) => total + stock.qty, 0),
      cells: Object.fromEntries(
        shown.map((column) => [columnKey(column), cellOf(product, column, byId).text])
      ),
    },
    sort: keys.map((key) => cellOf(product, key, byId).sort),
    name: product.name,
  }));

  rows.sort((a, b) => {
    for (const [i, key] of keys.entries()) {
      const x = a.sort[i];
      const y = b.sort[i];
      if (x === null || y === null) {
        if (x !== y) return x === null ? 1 : -1;
        continue;
      }
      const result = compareCells(x, y);
      if (result !== 0) return key.direction === "ASC" ? result : -result;
    }
    return compareCells(a.name, b.name) || a.row.id - b.row.id;
  });

  return {
    columns: shown.map((column) => ({ key: columnKey(column), label: columnLabel(column, byId) })),
    rows: rows.map(({ row }) => row),
  };
};
