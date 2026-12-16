"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RotateCcw,
  Search,
  X,
  XCircle,
} from "lucide-react";
import { HrShell } from "@/components/hr/HrShell";
import { LeaveRejectModal } from "@/components/hr/LeaveRejectModal";
import {
  LeaveStatusBadge,
  LeaveTypeBadge,
} from "@/components/hr/hr-badges";
import { useAuth } from "@/hooks/useAuth";
import { extractApiErrorMessage } from "@/lib/axios";
import { formatShortDate } from "@/lib/format";
import {
  getWorkforceLeaves,
  reviewLeaveApplication,
} from "@/services/hr.service";
import type { PaginationMeta } from "@/types/admin.types";
import type { LeaveRequestRecord, LeaveStatus } from "@/types/hr.types";

const DEFAULT_PAGINATION: PaginationMeta = {
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 1,
};

type StatusTab = "ALL" | LeaveStatus;

export default function HrLeavesPage() {
  return (
    <HrShell>
      <HrLeavesContent />
    </HrShell>
  );
}

function HrLeavesContent() {
  const { user: currentUser } = useAuth();
  const [statusFilter, setStatusFilter] = useState<StatusTab>("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);

  const [requests, setRequests] = useState<LeaveRequestRecord[]>([]);
  const [pagination, setPagination] =
    useState<PaginationMeta>(DEFAULT_PAGINATION);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [processingId, setProcessingId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<LeaveRequestRecord | null>(
    null
  );
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      const normalized = searchInput.trim();
      if (normalized !== debouncedSearch) {
        setIsLoading(true);
        setDebouncedSearch(normalized);
        setPage(1);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, debouncedSearch]);

  useEffect(() => {
    let active = true;

    async function loadLeaves() {
      try {
        const data = await getWorkforceLeaves({
          status: statusFilter === "ALL" ? undefined : statusFilter,
          search: debouncedSearch || undefined,
          page,
          limit: 10,
        });

        if (active) {
          setRequests(data.requests);
          setPagination(data.pagination);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(extractApiErrorMessage(err));
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadLeaves();

    return () => {
      active = false;
    };
  }, [statusFilter, debouncedSearch, page, reloadTick]);

  const handleApprove = async (leave: LeaveRequestRecord) => {
    if (processingId) return;
    setFeedback(null);
    setProcessingId(leave.id);

    try {
      const result = await reviewLeaveApplication(leave.id, {
        status: "APPROVED",
      });
      setRequests((prev) =>
        prev.map((item) =>
          item.id === result.leaveRequest.id ? result.leaveRequest : item
        )
      );
      setFeedback({
        type: "success",
        message: `${leave.user?.name ?? "Employee"}'s leave approved (${leave.totalDays} day(s) deducted).`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: extractApiErrorMessage(err),
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleRejected = (updated: LeaveRequestRecord, message: string) => {
    setRequests((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
    setFeedback({
      type: "success",
      message,
    });
  };

  const tabs: Array<{ value: StatusTab; label: string }> = [
    { value: "ALL", label: "All Requests" },
    { value: "PENDING", label: "Pending" },
    { value: "APPROVED", label: "Approved" },
    { value: "REJECTED", label: "Rejected" },
  ];

  return (
    <div className="space-y-5">
      {feedback && (
        <div
          role="alert"
          className={
            feedback.type === "success"
              ? "flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
              : "flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          }
        >
          <div className="flex items-start gap-2.5">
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
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss notification"
            className="rounded-md p-0.5 opacity-70 hover:opacity-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-surface p-4 shadow-xs lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => {
                  setIsLoading(true);
                  setStatusFilter(tab.value);
                  setPage(1);
                }}
                className={
                  active
                    ? "rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white"
                    : "rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-medium text-muted hover:bg-slate-100 hover:text-foreground"
                }
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search employee..."
            aria-label="Search leave requests"
            className="block w-full rounded-lg border border-border bg-background py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-slate-400 focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface py-16 shadow-xs">
          <Loader2
            className="h-6 w-6 animate-spin text-primary"
            aria-hidden="true"
          />
          <p className="mt-3 text-sm text-muted">
            Loading leave applications...
          </p>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-surface p-8 text-center shadow-xs">
          <AlertCircle
            className="mx-auto h-7 w-7 text-red-600"
            aria-hidden="true"
          />
          <p className="mt-2 text-sm font-semibold text-foreground">{error}</p>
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
      ) : requests.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-10 text-center shadow-xs">
          <CalendarClock
            className="mx-auto h-8 w-8 text-slate-400"
            aria-hidden="true"
          />
          <h2 className="mt-3 text-base font-semibold text-foreground">
            No leave applications found
          </h2>
          <p className="mt-1 text-sm text-muted">
            No leave requests match your current filter.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((leave) => {
            const isOwnRequest = leave.userId === currentUser?.id;
            const isPending = leave.status === "PENDING";
            const isBusy = processingId === leave.id;

            return (
              <article
                key={leave.id}
                className="rounded-2xl border border-border bg-surface p-5 shadow-xs"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-base font-bold text-foreground">
                        {leave.user?.name ?? "Employee"}
                      </h3>
                      <LeaveTypeBadge leaveType={leave.leaveType} />
                      <LeaveStatusBadge status={leave.status} />
                      {isOwnRequest && (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-muted">
                          Your Request
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-muted">
                      {leave.user?.email ?? "—"} ·{" "}
                      {leave.user?.department?.name ?? "Unassigned"} ·{" "}
                      {leave.user?.designation ?? "Staff"}
                    </p>

                    <p className="text-sm font-medium text-foreground">
                      {formatShortDate(leave.startDate)} →{" "}
                      {formatShortDate(leave.endDate)}{" "}
                      <span className="text-xs font-normal text-muted">
                        ({leave.totalDays}{" "}
                        {leave.totalDays === 1 ? "day" : "days"})
                      </span>
                    </p>

                    <p className="text-sm text-muted">{leave.reason}</p>

                    {leave.status === "REJECTED" && leave.rejectionReason && (
                      <p className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-xs text-red-700">
                        <strong>Rejection Reason:</strong>{" "}
                        {leave.rejectionReason}
                      </p>
                    )}

                    {leave.reviewedBy && (
                      <p className="text-xs text-muted">
                        Reviewed by {leave.reviewedBy.name} on{" "}
                        {formatShortDate(leave.reviewedAt)}
                      </p>
                    )}
                  </div>

                  {isPending && (
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        disabled={isOwnRequest || isBusy}
                        onClick={() => void handleApprove(leave)}
                        title={
                          isOwnRequest
                            ? "HR cannot approve their own leave application"
                            : "Approve leave request"
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isBusy ? (
                          <Loader2
                            className="h-3.5 w-3.5 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <CheckCircle2
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        )}
                        Approve
                      </button>

                      <button
                        type="button"
                        disabled={isOwnRequest || isBusy}
                        onClick={() => setRejectTarget(leave)}
                        title={
                          isOwnRequest
                            ? "HR cannot reject their own leave application"
                            : "Reject leave request"
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}

          <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-5 py-3.5 sm:flex-row">
            <p className="text-xs text-muted">
              Page {pagination.page} of {pagination.totalPages} (
              {pagination.total} total)
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => {
                  setIsLoading(true);
                  setPage(pagination.page - 1);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground hover:bg-slate-50 disabled:opacity-50"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Previous
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => {
                  setIsLoading(true);
                  setPage(pagination.page + 1);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground hover:bg-slate-50 disabled:opacity-50"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      <LeaveRejectModal
        leave={rejectTarget}
        onClose={() => setRejectTarget(null)}
        onRejected={handleRejected}
      />
    </div>
  );
}
