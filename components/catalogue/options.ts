import { CatalogueRef, ProductField, Property } from "@/types/entities";
import { PRODUCT_FIELD_LABELS, columnKey } from "@/lib/catalogue";

export type CatalogueOption = { key: string; label: string; ref: CatalogueRef };

export const catalogueOptions = (properties: Property[]): CatalogueOption[] => [
  ...(Object.keys(PRODUCT_FIELD_LABELS) as ProductField[]).map((productField) => ({
    key: columnKey({ propertyId: null, productField }),
    label: PRODUCT_FIELD_LABELS[productField],
    ref: { propertyId: null, productField },
  })),
  ...properties.map((property) => ({
    key: columnKey({ propertyId: property.id, productField: null }),
    label: property.name,
    ref: { propertyId: property.id, productField: null },
  })),
];

export const sendList = async (url: string, body: unknown) => {
  const response = await fetch(url, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error();
  }
};

export const buttonClass =
  "p-1 rounded text-lg hover:bg-zinc-200 disabled:opacity-30 disabled:hover:bg-transparent disabled:cursor-not-allowed";
