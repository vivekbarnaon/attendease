import { z } from "zod";

const dateOnlyRegex = /^\d{4}-\d{2}-\d{2}$/;

export const LEAVE_STATUS_VALUES = [
  "PENDING",
  "APPROVED",
  "REJECTED",
  "CANCELLED",
] as const;

export const leaveIdParamSchema = z.object({
  id: z.string().uuid("Invalid leave request ID."),
});

export const leaveTypeIdParamSchema = z.object({
  id: z.string().uuid("Invalid leave type ID."),
});

export const applyLeaveSchema = z
  .object({
    leaveTypeId: z.string().uuid("Please select a valid leave type."),
    startDate: z
      .string()
      .regex(dateOnlyRegex, "Start date must be in YYYY-MM-DD format."),
    endDate: z
      .string()
      .regex(dateOnlyRegex, "End date must be in YYYY-MM-DD format."),
    reason: z
      .string()
      .trim()
      .min(5, "Reason must be at least 5 characters.")
      .max(500, "Reason must not exceed 500 characters."),
  })
  .strict();

export const listMyLeavesQuerySchema = z.object({
  status: z.enum(LEAVE_STATUS_VALUES).optional(),
  leaveTypeId: z.string().uuid("Invalid leaveTypeId format.").optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const listWorkforceLeavesQuerySchema = z
  .object({
    status: z.enum(LEAVE_STATUS_VALUES).optional(),
    leaveTypeId: z.string().uuid("Invalid leaveTypeId format.").optional(),
    departmentId: z.string().uuid("Invalid departmentId format.").optional(),
    startDate: z
      .string()
      .regex(dateOnlyRegex, "Start date must be in YYYY-MM-DD format.")
      .optional(),
    endDate: z
      .string()
      .regex(dateOnlyRegex, "End date must be in YYYY-MM-DD format.")
      .optional(),
    search: z.string().trim().max(100).optional(),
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

export const rejectLeaveSchema = z
  .object({
    rejectionReason: z
      .string()
      .trim()
      .min(3, "Rejection reason (at least 3 characters) is required.")
      .max(500, "Rejection reason must not exceed 500 characters."),
  })
  .strict();

export const reviewLeaveSchema = z
  .object({
    status: z.enum(["APPROVED", "REJECTED"], {
      message: "Review status must be APPROVED or REJECTED.",
    }),
    rejectionReason: z
      .string()
      .trim()
      .max(500, "Rejection reason must not exceed 500 characters.")
      .optional(),
  })
  .refine(
    (data) =>
      data.status !== "REJECTED" ||
      (typeof data.rejectionReason === "string" &&
        data.rejectionReason.trim().length >= 3),
    {
      message:
        "Rejection reason (at least 3 characters) is required when rejecting.",
      path: ["rejectionReason"],
    }
  );

export const createLeaveTypeSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Leave type name must be at least 2 characters.")
      .max(60, "Leave type name must not exceed 60 characters."),
    code: z
      .string()
      .trim()
      .min(2)
      .max(24)
      .regex(/^[A-Za-z0-9_-]+$/, "Code may only contain letters, numbers, - or _.")
      .transform((val) => val.toUpperCase())
      .optional(),
    description: z.string().trim().max(240).nullable().optional(),
    defaultAllocation: z.coerce.number().int().min(0).max(365),
    allowNegativeBalance: z.boolean().default(false),
    isActive: z.boolean().default(true),
  })
  .strict();

export const updateLeaveTypeSchema = z
  .object({
    name: z.string().trim().min(2).max(60).optional(),
    description: z.string().trim().max(240).nullable().optional(),
    defaultAllocation: z.coerce.number().int().min(0).max(365).optional(),
    allowNegativeBalance: z.boolean().optional(),
    isActive: z.boolean().optional(),
  })
  .strict();

export type ApplyLeaveInput = z.infer<typeof applyLeaveSchema>;
export type ListMyLeavesQueryInput = z.infer<typeof listMyLeavesQuerySchema>;
export type ListWorkforceLeavesQueryInput = z.infer<
  typeof listWorkforceLeavesQuerySchema
>;
export type RejectLeaveInput = z.infer<typeof rejectLeaveSchema>;
export type ReviewLeaveInput = z.infer<typeof reviewLeaveSchema>;
export type CreateLeaveTypeInput = z.infer<typeof createLeaveTypeSchema>;
export type UpdateLeaveTypeInput = z.infer<typeof updateLeaveTypeSchema>;
