import { z } from "zod";

export const PRODUCT_FIELDS = [
  "NAME",
  "MANUFACTURER",
  "MANUFACTURER_PART_NO",
  "SUPPLIER",
  "SUPPLIER_PART_NO",
] as const;

const columnSchema = z
  .object({
    propertyId: z.string().min(1).nullable().optional(),
    productField: z.enum(PRODUCT_FIELDS).nullable().optional(),
  })
  .strict()
  .refine((column) => !column.propertyId !== !column.productField, {
    message: "Give either a property or a product field.",
  });

const sortKeySchema = z
  .object({
    propertyId: z.string().min(1).nullable().optional(),
    productField: z.enum(PRODUCT_FIELDS).nullable().optional(),
    direction: z.enum(["ASC", "DESC"]),
  })
  .strict()
  .refine((key) => !key.propertyId !== !key.productField, {
    message: "Give either a property or a product field.",
  });

const columnId = (column: { propertyId?: string | null; productField?: string | null }) =>
  column.propertyId ? `property:${column.propertyId}` : `field:${column.productField}`;

const unique = <T extends { propertyId?: string | null; productField?: string | null }>(
  list: T[]
) => new Set(list.map(columnId)).size === list.length;

export const catalogueColumnsSchema = z
  .object({ columns: z.array(columnSchema) })
  .strict()
  .refine((value) => unique(value.columns), {
    message: "A column can only be added once.",
    path: ["columns"],
  });

export const catalogueSortKeysSchema = z
  .object({ sortKeys: z.array(sortKeySchema) })
  .strict()
  .refine((value) => unique(value.sortKeys), {
    message: "A sort key can only be added once.",
    path: ["sortKeys"],
  });

export type CatalogueColumnsValues = z.infer<typeof catalogueColumnsSchema>;
export type CatalogueSortKeysValues = z.infer<typeof catalogueSortKeysSchema>;
