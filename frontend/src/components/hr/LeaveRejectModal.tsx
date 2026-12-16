"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Loader2, X, XCircle } from "lucide-react";
import {
  rejectLeaveSchema,
  type RejectLeaveFormValues,
} from "@/features/hr/apply-leave.schema";
import { extractApiErrorMessage } from "@/lib/axios";
import { cn } from "@/lib/cn";
import { reviewLeaveApplication } from "@/services/hr.service";
import type { LeaveRequestRecord } from "@/types/hr.types";

interface LeaveRejectModalProps {
  leave: LeaveRequestRecord | null;
  onClose: () => void;
  onRejected: (updated: LeaveRequestRecord, message: string) => void;
}

export function LeaveRejectModal({
  leave,
  onClose,
  onRejected,
}: LeaveRejectModalProps) {
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<RejectLeaveFormValues>({
    resolver: zodResolver(rejectLeaveSchema),
    defaultValues: { rejectionReason: "" },
  });

  if (!leave) return null;

  const handleClose = () => {
    if (isSubmitting) return;
    setServerError(null);
    reset();
    onClose();
  };

  const onSubmit = async (values: RejectLeaveFormValues) => {
    if (isSubmitting) return;
    setServerError(null);

    try {
      const result = await reviewLeaveApplication(leave.id, {
        status: "REJECTED",
        rejectionReason: values.rejectionReason,
      });
      reset();
      onRejected(result.leaveRequest, result.message);
      onClose();
    } catch (error) {
      setServerError(extractApiErrorMessage(error));
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reject-leave-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-50 text-red-600">
              <XCircle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="reject-leave-title"
                className="text-base font-bold text-foreground"
              >
                Reject Leave Request
              </h2>
              <p className="text-xs text-muted">
                {leave.user?.name ?? "Employee"} · {leave.totalDays} day(s)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-muted hover:bg-slate-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {serverError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-4">
          <label
            htmlFor="rejection-reason"
            className="block text-sm font-medium text-foreground"
          >
            Rejection Reason
          </label>
          <textarea
            id="rejection-reason"
            rows={3}
            disabled={isSubmitting}
            placeholder="Explain why this leave application cannot be approved..."
            className={cn(
              "mt-1.5 block w-full rounded-lg border bg-surface px-3.5 py-2.5 text-sm text-foreground placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20",
              errors.rejectionReason
                ? "border-red-400 focus:border-red-500"
                : "border-border focus:border-primary"
            )}
            {...register("rejectionReason")}
          />
          {errors.rejectionReason && (
            <p className="mt-1 text-xs font-medium text-red-600">
              {errors.rejectionReason.message}
            </p>
          )}

          <div className="mt-5 flex justify-end gap-2.5 border-t border-border pt-4">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-60"
            >
              {isSubmitting && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              <span>Confirm Rejection</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
