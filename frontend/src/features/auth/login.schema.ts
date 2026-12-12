import { z } from "zod";

export const loginSchema = z.object({
  role: z.enum(["ADMIN", "HR", "EMPLOYEE"], {
    message: "Please select a role.",
  }),
  email: z
    .string()
    .trim()
    .min(1, "Email address is required.")
    .email("Please enter a valid email address."),
  password: z.string().min(1, "Password is required."),
  rememberMe: z.boolean(),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
