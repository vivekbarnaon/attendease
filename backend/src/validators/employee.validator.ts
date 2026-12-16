import { z } from "zod";

export const updateEmployeeProfileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters.")
      .max(100, "Full name must not exceed 100 characters."),
  })
  .strict();

export type UpdateEmployeeProfileInput = z.infer<
  typeof updateEmployeeProfileSchema
>;
