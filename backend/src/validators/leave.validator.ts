import { z } from "zod";

const dateOnlyRegex = /^\d{4}-\d{2}-\d{2}$/;

export const applyLeaveSchema = z.object({
  leaveType: z.enum(["ANNUAL", "SICK", "CASUAL"], {
    message: "Leave type must be ANNUAL, SICK, or CASUAL.",
  }),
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
});

export const listMyLeavesQuerySchema = z.object({
  status: z.enum(["PENDING", "APPROVED", "REJECTED"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const listWorkforceLeavesQuerySchema = z.object({
  status: z.enum(["PENDING", "APPROVED", "REJECTED"]).optional(),
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const leaveIdParamSchema = z.object({
  id: z.string().uuid("Invalid leave request ID."),
});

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
      message: "Rejection reason (at least 3 characters) is required when rejecting.",
      path: ["rejectionReason"],
    }
  );

export type ApplyLeaveInput = z.infer<typeof applyLeaveSchema>;
export type ListMyLeavesQueryInput = z.infer<typeof listMyLeavesQuerySchema>;
export type ListWorkforceLeavesQueryInput = z.infer<
  typeof listWorkforceLeavesQuerySchema
>;
export type ReviewLeaveInput = z.infer<typeof reviewLeaveSchema>;
