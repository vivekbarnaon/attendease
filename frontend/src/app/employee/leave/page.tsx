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
  RefreshCw,
} from "lucide-react";
import { EmployeeShell } from "@/components/employee/EmployeeShell";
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
import type { LeaveStatus, MyLeavesData } from "@/types/hr.types";

const STATUS_TABS: Array<{ label: string; value: LeaveStatus | "ALL" }> = [
  { label: "All", value: "ALL" },
  { label: "Pending", value: "PENDING" },
  { label: "Approved", value: "APPROVED" },
  { label: "Rejected", value: "REJECTED" },
];

export default function EmployeeLeavePage() {
  const [data, setData] = useState<MyLeavesData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<LeaveStatus | "ALL">("ALL");
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);

  const [feedback, setFeedback] = useState<{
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
      leaveType: "ANNUAL",
      startDate: "",
      endDate: "",
      reason: "",
    },
  });

  useEffect(() => {
    let active = true;

    const loadLeaves = async () => {
      try {
        const result = await getMyLeaves({
          status: statusFilter === "ALL" ? undefined : statusFilter,
          page,
          limit: 10,
        });
        if (!active) return;
        setData(result);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(extractApiErrorMessage(err));
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void loadLeaves();
    return () => {
      active = false;
    };
  }, [statusFilter, page, reloadTick]);

  const handleStatusChange = (nextStatus: LeaveStatus | "ALL") => {
    setIsLoading(true);
    setStatusFilter(nextStatus);
    setPage(1);
  };

  const handleRetry = () => {
    setIsLoading(true);
    setError(null);
    setReloadTick((prev) => prev + 1);
  };

  const onSubmit = async (values: ApplyLeaveFormValues) => {
    setFeedback(null);
    try {
      const response = await applyForLeave(values);
      setFeedback({ type: "success", message: response.message });
      reset({
        leaveType: "ANNUAL",
        startDate: "",
        endDate: "",
        reason: "",
      });
      setIsLoading(true);
      setPage(1);
      setReloadTick((prev) => prev + 1);
    } catch (err) {
      setFeedback({
        type: "error",
        message: extractApiErrorMessage(err),
      });
    }
  };

  const balanceCards = data
    ? [
        {
          title: "Annual Leave",
          remaining: data.balance.annual.remaining,
          used: data.balance.annual.used,
          allocated: data.balance.annual.total,
        },
        {
          title: "Sick Leave",
          remaining: data.balance.sick.remaining,
          used: data.balance.sick.used,
          allocated: data.balance.sick.total,
        },
        {
          title: "Casual Leave",
          remaining: data.balance.casual.remaining,
          used: data.balance.casual.used,
          allocated: data.balance.casual.total,
        },
      ]
    : [];

  return (
    <EmployeeShell>
      <div className="space-y-6">
        {/* Leave Balances */}
        {data && (
          <section
            aria-label="Leave balances"
            className="grid grid-cols-1 gap-4 sm:grid-cols-3"
          >
            {balanceCards.map((card) => (
              <article
                key={card.title}
                className="rounded-xl border border-border bg-surface p-5 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-muted">{card.title}</p>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-muted">
                    {data.balance.year}
                  </span>
                </div>
                <p className="mt-2 text-3xl font-bold text-foreground">
                  {card.remaining}
                  <span className="ml-1.5 text-sm font-normal text-muted">
                    days left
                  </span>
                </p>
                <p className="mt-2 text-xs text-muted">
                  Used {card.used} of {card.allocated} allocated days
                </p>
              </article>
            ))}
          </section>
        )}

        {/* Apply Form + History */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Apply Form */}
          <section className="rounded-xl border border-border bg-surface p-6 shadow-xs lg:col-span-5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-50 text-accent-orange">
                <CalendarPlus className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Apply for Leave
                </h2>
                <p className="text-xs text-muted">
                  Submitted requests require HR review and approval
                </p>
              </div>
            </div>

            {feedback && (
              <div
                className={cn(
                  "mt-4 flex items-start gap-2.5 rounded-lg border p-3 text-sm",
                  feedback.type === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-red-200 bg-red-50 text-red-700"
                )}
              >
                {feedback.type === "success" ? (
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
                <span>{feedback.message}</span>
              </div>
            )}

            <form
              onSubmit={handleSubmit(onSubmit)}
              className="mt-5 space-y-4"
              noValidate
            >
              <div>
                <label
                  htmlFor="leaveType"
                  className="mb-1.5 block text-sm font-medium text-foreground"
                >
                  Leave Type
                </label>
                <select
                  id="leaveType"
                  {...register("leaveType")}
                  className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="ANNUAL">Annual Leave</option>
                  <option value="SICK">Sick Leave</option>
                  <option value="CASUAL">Casual Leave</option>
                </select>
                {errors.leaveType && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.leaveType.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="startDate"
                    className="mb-1.5 block text-sm font-medium text-foreground"
                  >
                    Start Date
                  </label>
                  <input
                    id="startDate"
                    type="date"
                    {...register("startDate")}
                    className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                  {errors.startDate && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.startDate.message}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="endDate"
                    className="mb-1.5 block text-sm font-medium text-foreground"
                  >
                    End Date
                  </label>
                  <input
                    id="endDate"
                    type="date"
                    {...register("endDate")}
                    className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                  {errors.endDate && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.endDate.message}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="reason"
                  className="mb-1.5 block text-sm font-medium text-foreground"
                >
                  Reason
                </label>
                <textarea
                  id="reason"
                  rows={4}
                  placeholder="Provide a brief reason for your leave application..."
                  {...register("reason")}
                  className="w-full rounded-lg border border-border bg-surface p-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
                {errors.reason && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.reason.message}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                    Submitting...
                  </>
                ) : (
                  "Submit Leave Application"
                )}
              </button>
            </form>
          </section>

          {/* Leave History */}
          <section
            id="history"
            className="overflow-hidden rounded-xl border border-border bg-surface shadow-xs lg:col-span-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  My Leave History
                </h2>
                <p className="text-xs text-muted">
                  Track approval status, duration, and HR review notes
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {STATUS_TABS.map((tab) => (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => handleStatusChange(tab.value)}
                    className={cn(
                      "rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors",
                      statusFilter === tab.value
                        ? "bg-primary text-white"
                        : "bg-slate-100 text-muted hover:text-foreground"
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {isLoading ? (
              <div className="space-y-3 p-6">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div
                    key={index}
                    className="h-20 animate-pulse rounded-lg bg-slate-100"
                  />
                ))}
              </div>
            ) : error ? (
              <div className="p-6">
                <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  <p className="font-semibold">Unable to load leave history</p>
                  <p className="mt-1">{error}</p>
                  <button
                    type="button"
                    onClick={handleRetry}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    Retry
                  </button>
                </div>
              </div>
            ) : !data || data.requests.length === 0 ? (
              <div className="px-6 py-12 text-center text-sm text-muted">
                No leave applications found for this filter.
              </div>
            ) : (
              <>
                <div className="divide-y divide-border">
                  {data.requests.map((item) => (
                    <article key={item.id} className="px-6 py-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <LeaveTypeBadge leaveType={item.leaveType} />
                          <span className="text-sm font-semibold text-foreground">
                            {formatShortDate(item.startDate)} –{" "}
                            {formatShortDate(item.endDate)}
                          </span>
                          <span className="text-xs text-muted">
                            ({item.totalDays}{" "}
                            {item.totalDays === 1 ? "day" : "days"})
                          </span>
                        </div>
                        <LeaveStatusBadge status={item.status} />
                      </div>

                      <p className="mt-2 text-sm text-muted">{item.reason}</p>

                      <p className="mt-2 text-xs text-muted">
                        Applied on {formatShortDate(item.createdAt)}
                        {item.reviewedAt
                          ? ` · Reviewed on ${formatShortDate(item.reviewedAt)}`
                          : ""}
                      </p>

                      {item.status === "REJECTED" && item.rejectionReason && (
                        <div className="mt-2.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                          <span className="font-semibold">
                            Rejection reason:
                          </span>{" "}
                          {item.rejectionReason}
                        </div>
                      )}
                    </article>
                  ))}
                </div>

                {data.pagination.totalPages > 1 && (
                  <div className="flex items-center justify-between border-t border-border px-6 py-3.5 text-xs text-muted">
                    <span>
                      Page {data.pagination.page} of{" "}
                      {data.pagination.totalPages} ({data.pagination.total}{" "}
                      total)
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={data.pagination.page <= 1}
                        onClick={() => {
                          setIsLoading(true);
                          setPage((prev) => Math.max(1, prev - 1));
                        }}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-border px-2.5 font-medium text-foreground hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <ChevronLeft
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        Prev
                      </button>
                      <button
                        type="button"
                        disabled={
                          data.pagination.page >= data.pagination.totalPages
                        }
                        onClick={() => {
                          setIsLoading(true);
                          setPage((prev) => prev + 1);
                        }}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-border px-2.5 font-medium text-foreground hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Next
                        <ChevronRight
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </div>
    </EmployeeShell>
  );
}
