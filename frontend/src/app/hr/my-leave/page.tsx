"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RotateCcw,
  X,
} from "lucide-react";
import { HrShell } from "@/components/hr/HrShell";
import {
  LeaveStatusBadge,
  LeaveTypeBadge,
} from "@/components/hr/hr-badges";
import {
  applyLeaveSchema,
  type ApplyLeaveFormValues,
} from "@/features/hr/apply-leave.schema";
import { extractApiErrorMessage } from "@/lib/axios";
import { cn } from "@/lib/cn";
import { formatShortDate } from "@/lib/format";
import { applyForLeave, getMyLeaves } from "@/services/hr.service";
import type { MyLeavesData } from "@/types/hr.types";

export default function HrMyLeavePage() {
  return (
    <HrShell>
      <HrMyLeaveContent />
    </HrShell>
  );
}

function HrMyLeaveContent() {
  const [data, setData] = useState<MyLeavesData | null>(null);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [submitFeedback, setSubmitFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ApplyLeaveFormValues>({
    resolver: zodResolver(applyLeaveSchema),
    defaultValues: {
      leaveType: "CASUAL",
      startDate: "",
      endDate: "",
      reason: "",
    },
  });

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const result = await getMyLeaves({ page, limit: 10 });
        if (active) {
          setData(result);
          setLoadError(null);
        }
      } catch (err) {
        if (active) {
          setLoadError(extractApiErrorMessage(err));
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [page, reloadTick]);

  const onSubmit = async (values: ApplyLeaveFormValues) => {
    if (isSubmitting) return;
    setSubmitFeedback(null);

    try {
      const result = await applyForLeave(values);
      reset({
        leaveType: "CASUAL",
        startDate: "",
        endDate: "",
        reason: "",
      });
      setSubmitFeedback({
        type: "success",
        message: result.message,
      });
      setPage(1);
      setReloadTick((prev) => prev + 1);
    } catch (err) {
      setSubmitFeedback({
        type: "error",
        message: extractApiErrorMessage(err),
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface py-16 shadow-xs">
        <Loader2
          className="h-6 w-6 animate-spin text-primary"
          aria-hidden="true"
        />
        <p className="mt-3 text-sm text-muted">Loading leave balances...</p>
      </div>
    );
  }

  if (loadError || !data) {
    return (
      <div className="rounded-2xl border border-red-200 bg-surface p-8 text-center shadow-xs">
        <AlertCircle
          className="mx-auto h-7 w-7 text-red-600"
          aria-hidden="true"
        />
        <p className="mt-2 text-sm font-semibold text-foreground">
          {loadError ?? "Unable to load personal leave data."}
        </p>
        <button
          type="button"
          onClick={() => {
            setIsLoading(true);
            setReloadTick((prev) => prev + 1);
          }}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Retry
        </button>
      </div>
    );
  }

  const balanceCards = [
    { label: "Annual Leave", bucket: data.balance.annual },
    { label: "Sick Leave", bucket: data.balance.sick },
    { label: "Casual Leave", bucket: data.balance.casual },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        {balanceCards.map((card) => (
          <article
            key={card.label}
            className="rounded-xl border border-border bg-surface p-5 shadow-xs"
          >
            <p className="text-sm font-medium text-muted">
              {card.label} ({data.balance.year})
            </p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-foreground">
              {card.bucket.remaining}{" "}
              <span className="text-sm font-normal text-muted">
                / {card.bucket.total} days left
              </span>
            </p>
            <p className="mt-2 text-xs text-muted">
              Used: {card.bucket.used} day(s)
            </p>
          </article>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs lg:col-span-5">
          <div className="flex items-center gap-2.5 border-b border-border pb-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-50 text-accent-orange">
              <CalendarPlus className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold text-foreground">
                Apply for Leave
              </h2>
              <p className="text-xs text-muted">
                Same leave policy applies as all employees
              </p>
            </div>
          </div>

          {submitFeedback && (
            <div
              role="alert"
              className={
                submitFeedback.type === "success"
                  ? "mt-4 flex items-start justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800"
                  : "mt-4 flex items-start justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
              }
            >
              <div className="flex items-start gap-2">
                {submitFeedback.type === "success" ? (
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                ) : (
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                )}
                <span>{submitFeedback.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setSubmitFeedback(null)}
                aria-label="Dismiss alert"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="mt-5 space-y-4"
          >
            <div>
              <label
                htmlFor="leave-type"
                className="block text-sm font-medium text-foreground"
              >
                Leave Type
              </label>
              <select
                id="leave-type"
                disabled={isSubmitting}
                className="mt-1.5 block w-full rounded-lg border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                {...register("leaveType")}
              >
                <option value="CASUAL">Casual Leave</option>
                <option value="SICK">Sick Leave</option>
                <option value="ANNUAL">Annual Leave</option>
              </select>
              {errors.leaveType && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {errors.leaveType.message}
                </p>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="start-date"
                  className="block text-sm font-medium text-foreground"
                >
                  Start Date
                </label>
                <input
                  id="start-date"
                  type="date"
                  disabled={isSubmitting}
                  className={cn(
                    "mt-1.5 block w-full rounded-lg border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20",
                    errors.startDate
                      ? "border-red-400 focus:border-red-500"
                      : "border-border focus:border-primary"
                  )}
                  {...register("startDate")}
                />
                {errors.startDate && (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {errors.startDate.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="end-date"
                  className="block text-sm font-medium text-foreground"
                >
                  End Date
                </label>
                <input
                  id="end-date"
                  type="date"
                  disabled={isSubmitting}
                  className={cn(
                    "mt-1.5 block w-full rounded-lg border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20",
                    errors.endDate
                      ? "border-red-400 focus:border-red-500"
                      : "border-border focus:border-primary"
                  )}
                  {...register("endDate")}
                />
                {errors.endDate && (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {errors.endDate.message}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="leave-reason"
                className="block text-sm font-medium text-foreground"
              >
                Reason
              </label>
              <textarea
                id="leave-reason"
                rows={3}
                disabled={isSubmitting}
                placeholder="Briefly describe the reason for your leave..."
                className={cn(
                  "mt-1.5 block w-full rounded-lg border bg-surface px-3.5 py-2.5 text-sm text-foreground placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20",
                  errors.reason
                    ? "border-red-400 focus:border-red-500"
                    : "border-border focus:border-primary"
                )}
                {...register("reason")}
              />
              {errors.reason && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {errors.reason.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-primary-hover disabled:opacity-60"
            >
              {isSubmitting && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              <span>
                {isSubmitting ? "Submitting..." : "Submit Leave Application"}
              </span>
            </button>
          </form>
        </section>

        <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs lg:col-span-7">
          <div className="border-b border-border pb-4">
            <h2 className="text-base font-bold text-foreground">
              My Leave Applications
            </h2>
            <p className="text-xs text-muted">
              Track status and previous applications
            </p>
          </div>

          {data.requests.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted">
              You have not submitted any leave applications yet.
            </p>
          ) : (
            <>
              <ul className="mt-4 divide-y divide-border">
                {data.requests.map((req) => (
                  <li key={req.id} className="py-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <LeaveTypeBadge leaveType={req.leaveType} />
                        <LeaveStatusBadge status={req.status} />
                      </div>
                      <span className="text-xs text-muted">
                        Applied {formatShortDate(req.createdAt)}
                      </span>
                    </div>

                    <p className="mt-2 text-sm font-semibold text-foreground">
                      {formatShortDate(req.startDate)} →{" "}
                      {formatShortDate(req.endDate)} ({req.totalDays}{" "}
                      {req.totalDays === 1 ? "day" : "days"})
                    </p>
                    <p className="mt-1 text-sm text-muted">{req.reason}</p>

                    {req.status === "REJECTED" && req.rejectionReason && (
                      <p className="mt-2 rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-xs text-red-700">
                        <strong>Rejection Reason:</strong> {req.rejectionReason}
                      </p>
                    )}
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex items-center justify-between border-t border-border pt-4 text-xs text-muted">
                <span>
                  Page {data.pagination.page} of {data.pagination.totalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={data.pagination.page <= 1}
                    onClick={() => {
                      setIsLoading(true);
                      setPage(data.pagination.page - 1);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-3 py-1.5 font-medium text-foreground disabled:opacity-50"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={
                      data.pagination.page >= data.pagination.totalPages
                    }
                    onClick={() => {
                      setIsLoading(true);
                      setPage(data.pagination.page + 1);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-3 py-1.5 font-medium text-foreground disabled:opacity-50"
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
