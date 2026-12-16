import { z } from "zod";

export const listHrEmployeesQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  departmentId: z.string().uuid("Invalid departmentId format.").optional(),
  isActive: z
    .enum(["true", "false"])
    .transform((val) => val === "true")
    .optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export type ListHrEmployeesQueryInput = z.infer<
  typeof listHrEmployeesQuerySchema
>;
