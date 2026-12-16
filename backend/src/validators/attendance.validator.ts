import { z } from "zod";

const dateOnlyRegex = /^\d{4}-\d{2}-\d{2}$/;
const monthOnlyRegex = /^\d{4}-\d{2}$/;

export const listMyAttendanceQuerySchema = z.object({
  date: z
    .string()
    .regex(dateOnlyRegex, "Date must be in YYYY-MM-DD format.")
    .optional(),
  month: z
    .string()
    .regex(monthOnlyRegex, "Month must be in YYYY-MM format.")
    .optional(),
  status: z.enum(["PRESENT", "HALF_DAY", "ABSENT", "ON_LEAVE"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(50).default(15),
});

export const listWorkforceAttendanceQuerySchema = z.object({
  date: z
    .string()
    .regex(dateOnlyRegex, "Date must be in YYYY-MM-DD format.")
    .optional(),
  search: z.string().trim().max(100).optional(),
  departmentId: z.string().uuid("Invalid departmentId format.").optional(),
  status: z.enum(["PRESENT", "HALF_DAY", "ABSENT", "ON_LEAVE"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(15),
});

export type ListMyAttendanceQueryInput = z.infer<
  typeof listMyAttendanceQuerySchema
>;
export type ListWorkforceAttendanceQueryInput = z.infer<
  typeof listWorkforceAttendanceQuerySchema
>;
