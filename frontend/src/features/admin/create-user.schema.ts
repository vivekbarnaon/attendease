import { z } from "zod";

export const createUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(100, "Full name must not exceed 100 characters."),
  email: z
    .string()
    .trim()
    .min(1, "Email address is required.")
    .email("Please enter a valid email address."),
  role: z.enum(["HR", "EMPLOYEE"], {
    message: "Please select HR or Employee role.",
  }),
  department: z
    .string()
    .trim()
    .min(2, "Department name must be at least 2 characters.")
    .max(80, "Department name must not exceed 80 characters."),
  designation: z
    .string()
    .trim()
    .min(2, "Designation must be at least 2 characters.")
    .max(100, "Designation must not exceed 100 characters."),
});

export type CreateUserFormValues = z.infer<typeof createUserSchema>;
