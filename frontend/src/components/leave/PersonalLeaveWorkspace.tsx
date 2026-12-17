"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  Ban,
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  RefreshCw,
} from "lucide-react";
import {
  LeaveStatusBadge,
  LeaveTypeBadge,
} from "@/components/hr/hr-badges";
import { LeaveDetailModal } from "@/components/leave/LeaveDetailModal";
import {
  applyLeaveSchema,
  type ApplyLeaveFormValues,
} from "@/features/hr/apply-leave.schema";
import { extractApiErrorMessage } from "@/lib/axios";
import { cn } from "@/lib/cn";
import { formatShortDate } from "@/lib/format";
import { applyForLeave, getMyLeaves } from "@/services/hr.service";
import {
  cancelLeaveApplication,
  getLeaveTypes,
} from "@/services/leave.service";
import type {
  LeaveStatus,
  LeaveTypeConfig,
  MyLeavesData,
} from "@/types/hr.types";

const STATUS_TABS: Array<{ label: string; value: LeaveStatus | "ALL" }> = [
  { label: "All", value: "ALL" },
  { label: "Pending", value: "PENDING" },
  { label: "Approved", value: "APPROVED" },
  { label: "Rejected", value: "REJECTED" },
  { label: "Cancelled", value: "CANCELLED" },
];

export function PersonalLeaveWorkspace({
  subtitle = "Submitted requests require HR review and approval",
}: {
  subtitle?: string;
}) {
  const [data, setData] = useState<MyLeavesData | null>(null);
  const [leaveTypes, setLeaveTypes] = useState<LeaveTypeConfig[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<LeaveStatus | "ALL">("ALL");
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);

  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [selectedDetailId, setSelectedDetailId] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    getValues,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ApplyLeaveFormValues>({
    resolver: zodResolver(applyLeaveSchema),
    defaultValues: {
      leaveTypeId: "",
      startDate: "",
      endDate: "",
      reason: "",
    },
  });

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const [leavesRes, typesRes] = await Promise.all([
          getMyLeaves({
            status: statusFilter === "ALL" ? undefined : statusFilter,
            page,
            limit: 10,
          }),
          getLeaveTypes(),
        ]);
        if (!active) return;
        setData(leavesRes);
        setLeaveTypes(typesRes);
        if (!getValues("leaveTypeId") && typesRes.length > 0) {
          setValue("leaveTypeId", typesRes[0].id);
        }
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(extractApiErrorMessage(err));
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [statusFilter, page, reloadTick, getValues, setValue]);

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
    if (isSubmitting) return;
    setFeedback(null);
    try {
      const response = await applyForLeave(values);
      setFeedback({ type: "success", message: response.message });
      reset({
        leaveTypeId: leaveTypes[0]?.id ?? "",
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

  const handleCancel = async (leaveId: string) => {
    if (cancellingId) return;
    setFeedback(null);
    setCancellingId(leaveId);
    try {
      const response = await cancelLeaveApplication(leaveId);
      setFeedback({ type: "success", message: response.message });
      setIsLoading(true);
      setReloadTick((prev) => prev + 1);
    } catch (err) {
      setFeedback({ type: "error", message: extractApiErrorMessage(err) });
    } finally {
      setCancellingId(null);
    }
  };

  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      {/* Dynamic Leave Balance Cards */}
      {data && data.balances.length > 0 && (
        <section
          aria-label="Leave balances"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {data.balances.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border border-border bg-surface p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-orange-300/80"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-foreground">
                  {item.leaveType.name}
                </p>
                <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-muted">
                  {data.year}
                </span>
              </div>

              {item.leaveType.allowNegativeBalance ? (
                <>
                  <p className="mt-2 text-2xl font-bold text-foreground">
                    {item.usedDays}
                    <span className="ml-1.5 text-sm font-normal text-muted">
                      days taken
                    </span>
                  </p>
                  <p className="mt-2 text-xs text-muted">
                    Unpaid policy · No fixed cap
                  </p>
                </>
              ) : (
                <>
                  <p className="mt-2 text-3xl font-bold text-foreground">
                    {item.remainingDays}
                    <span className="ml-1.5 text-sm font-normal text-muted">
                      days left
                    </span>
                  </p>
                  <p className="mt-2 text-xs text-muted">
                    Used {item.usedDays} of {item.allocatedDays} allocated days
                  </p>
                </>
              )}
            </article>
          ))}
        </section>
      )}

      {/* Status Summary Bar */}
      {data && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-border bg-surface px-4 py-3 text-xs">
            <p className="text-muted">Pending</p>
            <p className="mt-1 text-lg font-bold text-amber-700">
              {data.summary.pendingCount}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-surface px-4 py-3 text-xs">
            <p className="text-muted">Approved</p>
            <p className="mt-1 text-lg font-bold text-emerald-700">
              {data.summary.approvedCount}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-surface px-4 py-3 text-xs">
            <p className="text-muted">Rejected</p>
            <p className="mt-1 text-lg font-bold text-red-700">
              {data.summary.rejectedCount}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-surface px-4 py-3 text-xs">
            <p className="text-muted">Cancelled</p>
            <p className="mt-1 text-lg font-bold text-stone-600">
              {data.summary.cancelledCount}
            </p>
          </div>
        </div>
      )}

      {/* Apply Form + History */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs lg:col-span-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-50 text-accent-orange">
              <CalendarPlus className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Apply for Leave
              </h2>
              <p className="text-xs text-muted">{subtitle}</p>
            </div>
          </div>

          {feedback && (
            <div
              role="alert"
              className={cn(
                "mt-4 flex items-start gap-2.5 rounded-xl border p-3 text-sm",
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
                htmlFor="leaveTypeId"
                className="mb-1.5 block text-sm font-medium text-foreground"
              >
                Leave Type
              </label>
              <select
                id="leaveTypeId"
                {...register("leaveTypeId")}
                disabled={leaveTypes.length === 0 || isSubmitting}
                className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                {leaveTypes.length === 0 ? (
                  <option value="">Loading leave types...</option>
                ) : (
                  leaveTypes.map((lt) => (
                    <option key={lt.id} value={lt.id}>
                      {lt.name}
                    </option>
                  ))
                )}
              </select>
              {errors.leaveTypeId && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.leaveTypeId.message}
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
              disabled={isSubmitting || leaveTypes.length === 0}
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
          className="overflow-hidden rounded-2xl border border-border bg-surface shadow-xs lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                My Leave History
              </h2>
              <p className="text-xs text-muted">
                Track approvals, audit logs, or cancel pending/upcoming requests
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
                      : "bg-stone-100 text-muted hover:text-foreground"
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
                  className="h-20 animate-pulse rounded-lg bg-stone-100"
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
                {data.requests.map((item) => {
                  const canCancel =
                    item.status === "PENDING" ||
                    (item.status === "APPROVED" &&
                      item.endDate.slice(0, 10) >= todayIso);
                  return (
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

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs text-muted">
                          Applied {formatShortDate(item.createdAt)}
                          {item.reviewedAt
                            ? ` · Reviewed ${formatShortDate(item.reviewedAt)}`
                            : ""}
                        </p>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedDetailId(item.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-medium text-foreground hover:bg-stone-50"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            Details
                          </button>

                          {canCancel && (
                            <button
                              type="button"
                              disabled={cancellingId === item.id}
                              onClick={() => void handleCancel(item.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60"
                            >
                              {cancellingId === item.id ? (
                                <Loader2
                                  className="h-3 w-3 animate-spin"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Ban className="h-3 w-3" aria-hidden="true" />
                              )}
                              Cancel
                            </button>
                          )}
                        </div>
                      </div>

                      {item.status === "REJECTED" && item.rejectionReason && (
                        <div className="mt-2.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                          <span className="font-semibold">
                            Rejection reason:
                          </span>{" "}
                          {item.rejectionReason}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>

              {data.pagination.totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-border px-6 py-3.5 text-xs text-muted">
                  <span>
                    Page {data.pagination.page} of {data.pagination.totalPages} (
                    {data.pagination.total} total)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={data.pagination.page <= 1}
                      onClick={() => {
                        setIsLoading(true);
                        setPage((prev) => Math.max(1, prev - 1));
                      }}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-border px-2.5 font-medium text-foreground hover:bg-stone-50 disabled:opacity-50"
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
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-border px-2.5 font-medium text-foreground hover:bg-stone-50 disabled:opacity-50"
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

      {selectedDetailId && (
        <LeaveDetailModal
          leaveId={selectedDetailId}
          onClose={() => setSelectedDetailId(null)}
        />
      )}
    </div>
  );
}
