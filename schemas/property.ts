import { z } from "zod";

export const addPropertySchema = z.object({
  name: z.string().min(1, { message: "Name is required." }),
  type: z.string(),
  units: z.string().optional(),
  unitPosition: z.string().optional(),
});

export type AddPropertyValues = z.infer<typeof addPropertySchema>;

export const updatePropertyCatalogueSchema = z
  .object({
    showInCatalogue: z.boolean({ message: "showInCatalogue must be true or false." }).optional(),
    position: z
      .number({ message: "Position must be a number." })
      .int({ message: "Position must be a whole number." })
      .min(0, { message: "Position cannot be negative." })
      .optional(),
  })
  .strict()
  .refine((value) => value.showInCatalogue !== undefined || value.position !== undefined, {
    message: "Nothing to update.",
  });

export type UpdatePropertyCatalogueValues = z.infer<typeof updatePropertyCatalogueSchema>;
