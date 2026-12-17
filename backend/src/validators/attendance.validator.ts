import { z } from "zod";
import { isValidTimeZone } from "../utils/date.js";

const dateOnlyRegex = /^\d{4}-\d{2}-\d{2}$/;
const monthOnlyRegex = /^\d{4}-\d{2}$/;
const hhmmRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

export const ATTENDANCE_STATUS_VALUES = [
  "PRESENT",
  "HALF_DAY",
  "ABSENT",
  "LATE",
  "ON_LEAVE",
  "PENDING",
] as const;

export const attendanceIdParamSchema = z.object({
  id: z.string().uuid("Invalid attendance ID format."),
});

export const listMyAttendanceQuerySchema = z
  .object({
    date: z
      .string()
      .regex(dateOnlyRegex, "Date must be in YYYY-MM-DD format.")
      .optional(),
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
    status: z.enum(ATTENDANCE_STATUS_VALUES).optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().min(1).max(50).default(15),
  })
  .refine(
    (data) =>
      !data.startDate || !data.endDate || data.endDate >= data.startDate,
    {
      message: "End date cannot be earlier than start date.",
      path: ["endDate"],
    }
  );

export const listWorkforceAttendanceQuerySchema = z
  .object({
    date: z
      .string()
      .regex(dateOnlyRegex, "Date must be in YYYY-MM-DD format.")
      .optional(),
    startDate: z
      .string()
      .regex(dateOnlyRegex, "Start date must be in YYYY-MM-DD format.")
      .optional(),
    endDate: z
      .string()
      .regex(dateOnlyRegex, "End date must be in YYYY-MM-DD format.")
      .optional(),
    search: z.string().trim().max(100).optional(),
    departmentId: z.string().uuid("Invalid departmentId format.").optional(),
    status: z.enum(ATTENDANCE_STATUS_VALUES).optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().min(1).max(100).default(15),
  })
  .refine(
    (data) =>
      !data.startDate || !data.endDate || data.endDate >= data.startDate,
    {
      message: "End date cannot be earlier than start date.",
      path: ["endDate"],
    }
  );

export const updateAttendanceSchema = z
  .object({
    checkIn: z.string().datetime({ offset: true }).nullable().optional(),
    checkOut: z.string().datetime({ offset: true }).nullable().optional(),
    status: z.enum(ATTENDANCE_STATUS_VALUES).optional(),
    notes: z
      .string()
      .trim()
      .min(3, "Remarks must be at least 3 characters.")
      .max(500, "Remarks must not exceed 500 characters."),
  })
  .strict();

export const updateAttendancePolicySchema = z
  .object({
    timezone: z
      .string()
      .trim()
      .min(1)
      .max(64)
      .refine(isValidTimeZone, "Invalid IANA timezone identifier.")
      .optional(),
    workStartTime: z
      .string()
      .regex(hhmmRegex, "Work start time must be in HH:mm format.")
      .nullable()
      .optional(),
    workEndTime: z
      .string()
      .regex(hhmmRegex, "Work end time must be in HH:mm format.")
      .nullable()
      .optional(),
    gracePeriodMinutes: z.coerce.number().int().min(0).max(180).optional(),
    expectedDailyMinutes: z.coerce
      .number()
      .int()
      .min(60)
      .max(960)
      .nullable()
      .optional(),
    minFullDayMinutes: z.coerce
      .number()
      .int()
      .min(60)
      .max(960)
      .nullable()
      .optional(),
    minHalfDayMinutes: z.coerce.number().int().min(0).max(720).optional(),
    breakMinutes: z.coerce.number().int().min(0).max(240).optional(),
    weeklyWorkingDays: z
      .array(z.coerce.number().int().min(1).max(7))
      .max(7)
      .optional(),
    allowOvernightShifts: z.boolean().optional(),
  })
  .strict();

export type ListMyAttendanceQueryInput = z.infer<
  typeof listMyAttendanceQuerySchema
>;
export type ListWorkforceAttendanceQueryInput = z.infer<
  typeof listWorkforceAttendanceQuerySchema
>;
export type UpdateAttendanceInput = z.infer<typeof updateAttendanceSchema>;
export type UpdateAttendancePolicyInput = z.infer<
  typeof updateAttendancePolicySchema
>;
