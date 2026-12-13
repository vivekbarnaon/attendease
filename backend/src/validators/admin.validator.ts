import { z } from "zod";

export const createInvitedUserSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters.")
      .max(100, "Name must not exceed 100 characters."),
    email: z
      .string()
      .trim()
      .min(1, "Email address is required.")
      .email("Please provide a valid email address.")
      .transform((val) => val.toLowerCase()),
    role: z.enum(["HR", "EMPLOYEE"], {
      message: "Admin can only create HR or EMPLOYEE accounts.",
    }),
    departmentId: z.string().uuid("Invalid departmentId format.").optional(),
    department: z
      .string()
      .trim()
      .min(2, "Department name must be at least 2 characters.")
      .max(80, "Department name must not exceed 80 characters.")
      .optional(),
    designation: z
      .string()
      .trim()
      .min(2, "Designation must be at least 2 characters.")
      .max(100, "Designation must not exceed 100 characters."),
  })
  .refine((data) => Boolean(data.departmentId || data.department), {
    message: "Either departmentId or department name is required.",
    path: ["department"],
  });

export const listUsersQuerySchema = z.object({
  role: z.enum(["ADMIN", "HR", "EMPLOYEE"]).optional(),
  isActive: z
    .enum(["true", "false"])
    .transform((val) => val === "true")
    .optional(),
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const userIdParamSchema = z.object({
  id: z.string().uuid("Invalid user ID format."),
});

export const updateUserStatusSchema = z.object({
  isActive: z.boolean({
    message: "isActive must be a boolean value.",
  }),
});

export type CreateInvitedUserInput = z.infer<typeof createInvitedUserSchema>;
export type ListUsersQueryInput = z.infer<typeof listUsersQuerySchema>;
export type UpdateUserStatusInput = z.infer<typeof updateUserStatusSchema>;
