import { z } from "zod";
import { ATTENDANCE_STATUS_VALUES } from "./attendance.validator.js";

const dateOnlyRegex = /^\d{4}-\d{2}-\d{2}$/;
const monthOnlyRegex = /^\d{4}-\d{2}$/;

function validateMaxRangeDays(start?: string, end?: string): boolean {
  if (!start || !end) return true;
  const s = new Date(`${start}T00:00:00.000Z`).getTime();
  const e = new Date(`${end}T00:00:00.000Z`).getTime();
  return (e - s) / (24 * 60 * 60 * 1000) <= 366;
}

export const personalDailyQuerySchema = z.object({
  date: z
    .string()
    .regex(dateOnlyRegex, "Date must be in YYYY-MM-DD format.")
    .optional(),
});

export const personalWeeklyQuerySchema = z.object({
  weekStart: z
    .string()
    .regex(dateOnlyRegex, "weekStart must be in YYYY-MM-DD format.")
    .optional(),
});

export const personalMonthlyQuerySchema = z
  .object({
    month: z
      .string()
      .regex(monthOnlyRegex, "Month must be in YYYY-MM format.")
      .optional(),
    startDate: z
      .string()
      .regex(dateOnlyRegex, "Start date must be in YYYY-MM-DD format.")
      .optional(),
    endDate: z
      .string()
      .regex(dateOnlyRegex, "End date must be in YYYY-MM-DD format.")
      .optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().min(1).max(60).default(20),
  })
  .refine(
    (d) => !d.startDate || !d.endDate || d.endDate >= d.startDate,
    {
      message: "End date cannot be earlier than start date.",
      path: ["endDate"],
    }
  )
  .refine((d) => validateMaxRangeDays(d.startDate, d.endDate), {
    message: "Date range cannot exceed 366 days.",
    path: ["endDate"],
  });

export const employeeIdParamSchema = z.object({
  id: z.string().uuid("Invalid employee ID format."),
});

export const workforceWorkingHoursQuerySchema = z
  .object({
    startDate: z
      .string()
      .regex(dateOnlyRegex, "Start date must be in YYYY-MM-DD format.")
      .optional(),
    endDate: z
      .string()
      .regex(dateOnlyRegex, "End date must be in YYYY-MM-DD format.")
      .optional(),
    departmentId: z.string().uuid("Invalid departmentId format.").optional(),
    search: z.string().trim().max(100).optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().min(1).max(100).default(15),
  })
  .refine(
    (d) => !d.startDate || !d.endDate || d.endDate >= d.startDate,
    {
      message: "End date cannot be earlier than start date.",
      path: ["endDate"],
    }
  )
  .refine((d) => validateMaxRangeDays(d.startDate, d.endDate), {
    message: "Date range cannot exceed 366 days.",
    path: ["endDate"],
  });

export const reportQuerySchema = z
  .object({
    startDate: z
      .string()
      .regex(dateOnlyRegex, "Start date must be in YYYY-MM-DD format.")
      .optional(),
    endDate: z
      .string()
      .regex(dateOnlyRegex, "End date must be in YYYY-MM-DD format.")
      .optional(),
    month: z
      .string()
      .regex(monthOnlyRegex, "Month must be in YYYY-MM format.")
      .optional(),
    departmentId: z.string().uuid("Invalid departmentId format.").optional(),
    status: z.enum(ATTENDANCE_STATUS_VALUES).optional(),
    search: z.string().trim().max(100).optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    format: z.enum(["json", "csv"]).default("json"),
  })
  .refine(
    (d) => !d.startDate || !d.endDate || d.endDate >= d.startDate,
    {
      message: "End date cannot be earlier than start date.",
      path: ["endDate"],
    }
  )
  .refine((d) => validateMaxRangeDays(d.startDate, d.endDate), {
    message: "Date range cannot exceed 366 days.",
    path: ["endDate"],
  });

export type PersonalDailyQueryInput = z.infer<typeof personalDailyQuerySchema>;
export type PersonalWeeklyQueryInput = z.infer<typeof personalWeeklyQuerySchema>;
export type PersonalMonthlyQueryInput = z.infer<typeof personalMonthlyQuerySchema>;
export type WorkforceWorkingHoursQueryInput = z.infer<
  typeof workforceWorkingHoursQuerySchema
>;
export type ReportQueryInput = z.infer<typeof reportQuerySchema>;
