import { z } from "zod";

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const applyLeaveSchema = z
  .object({
    leaveType: z.enum(["ANNUAL", "SICK", "CASUAL"], {
      message: "Please select a leave type.",
    }),
    startDate: z
      .string()
      .regex(dateRegex, "Start date is required."),
    endDate: z
      .string()
      .regex(dateRegex, "End date is required."),
    reason: z
      .string()
      .trim()
      .min(5, "Reason must be at least 5 characters.")
      .max(500, "Reason must not exceed 500 characters."),
  })
  .refine((data) => data.endDate >= data.startDate, {
    message: "End date cannot be earlier than start date.",
    path: ["endDate"],
  });

export const rejectLeaveSchema = z.object({
  rejectionReason: z
    .string()
    .trim()
    .min(3, "Please enter a rejection reason (at least 3 characters).")
    .max(500, "Rejection reason must not exceed 500 characters."),
});

export type ApplyLeaveFormValues = z.infer<typeof applyLeaveSchema>;
export type RejectLeaveFormValues = z.infer<typeof rejectLeaveSchema>;
