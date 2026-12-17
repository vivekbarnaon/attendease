"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BarChart3,
  Building2,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Loader2,
  Plane,
  RotateCcw,
  Search,
  Settings2,
  X,
  XCircle,
} from "lucide-react";
import { AdminStatCard } from "@/components/admin/AdminStatCard";
import { LeaveRejectModal } from "@/components/hr/LeaveRejectModal";
import {
  LeaveStatusBadge,
  LeaveTypeBadge,
} from "@/components/hr/hr-badges";
import { LeaveDetailModal } from "@/components/leave/LeaveDetailModal";
import { LeavePolicyModal } from "@/components/leave/LeavePolicyModal";
import { useAuth } from "@/hooks/useAuth";
import { extractApiErrorMessage } from "@/lib/axios";
import { formatShortDate } from "@/lib/format";
import { getWorkforceLeaves } from "@/services/hr.service";
import { approveLeaveApplication } from "@/services/leave.service";
import type { PaginationMeta } from "@/types/admin.types";
import type { DepartmentSummary } from "@/types/auth.types";
import type {
  LeaveDepartmentSummary,
  LeaveRequestRecord,
  LeaveStatus,
  LeaveTypeConfig,
  LeaveTypeUsageSummary,
  WorkforceLeavesSummary,
} from "@/types/hr.types";

const DEFAULT_PAGINATION: PaginationMeta = {
  total: 0,
  page: 1,
  limit: 15,
  totalPages: 1,
};

type StatusTab = "ALL" | LeaveStatus;

export function WorkforceLeaveWorkspace({
  roleMode,
}: {
  roleMode: "HR" | "ADMIN";
}) {
  const { user: currentUser } = useAuth();

  const [statusFilter, setStatusFilter] = useState<StatusTab>("ALL");
  const [leaveTypeFilter, setLeaveTypeFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [startDateFilter, setStartDateFilter] = useState("");
  const [endDateFilter, setEndDateFilter] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);

  const [requests, setRequests] = useState<LeaveRequestRecord[]>([]);
  const [summary, setSummary] = useState<WorkforceLeavesSummary | null>(null);
  const [departmentSummary, setDepartmentSummary] = useState<
    LeaveDepartmentSummary[]
  >([]);
  const [usageByType, setUsageByType] = useState<LeaveTypeUsageSummary[]>([]);
  const [leaveTypes, setLeaveTypes] = useState<LeaveTypeConfig[]>([]);
  const [departments, setDepartments] = useState<DepartmentSummary[]>([]);
  const [pagination, setPagination] =
    useState<PaginationMeta>(DEFAULT_PAGINATION);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [processingId, setProcessingId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<LeaveRequestRecord | null>(
    null
  );
  const [selectedDetailId, setSelectedDetailId] = useState<string | null>(null);
  const [isPolicyOpen, setIsPolicyOpen] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const hasInvalidDateRange = Boolean(
    startDateFilter && endDateFilter && endDateFilter < startDateFilter
  );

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
    if (hasInvalidDateRange) return;
    let active = true;

    async function loadLeaves() {
      try {
        const data = await getWorkforceLeaves({
          status: statusFilter === "ALL" ? undefined : statusFilter,
          leaveTypeId: leaveTypeFilter || undefined,
          departmentId: departmentFilter || undefined,
          startDate: startDateFilter || undefined,
          endDate: endDateFilter || undefined,
          search: debouncedSearch || undefined,
          page,
          limit: 15,
        });

        if (active) {
          setRequests(data.requests);
          setSummary(data.summary);
          setDepartmentSummary(data.departmentSummary);
          setUsageByType(data.usageByLeaveType);
          setLeaveTypes(data.leaveTypes);
          setDepartments(data.departments);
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
  }, [
    statusFilter,
    leaveTypeFilter,
    departmentFilter,
    startDateFilter,
    endDateFilter,
    debouncedSearch,
    page,
    reloadTick,
    hasInvalidDateRange,
  ]);

  const handleApprove = async (leave: LeaveRequestRecord) => {
    if (processingId) return;
    setFeedback(null);
    setProcessingId(leave.id);
    try {
      const result = await approveLeaveApplication(leave.id);
      setFeedback({
        type: "success",
        message: `${leave.user?.name ?? "Employee"}'s leave approved (${leave.totalDays} day(s) deducted).`,
      });
      setIsLoading(true);
      setReloadTick((prev) => prev + 1);
      setRequests((prev) =>
        prev.map((item) =>
          item.id === result.leaveRequest.id ? result.leaveRequest : item
        )
      );
    } catch (err) {
      setFeedback({
        type: "error",
        message: extractApiErrorMessage(err),
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleRejected = (_updated: LeaveRequestRecord, message: string) => {
    setFeedback({ type: "success", message });
    setIsLoading(true);
    setReloadTick((prev) => prev + 1);
  };

  const handlePolicyUpdated = (message: string) => {
    setFeedback({ type: "success", message });
    setIsLoading(true);
    setReloadTick((prev) => prev + 1);
  };

  const handleResetFilters = () => {
    setIsLoading(true);
    setStatusFilter("ALL");
    setLeaveTypeFilter("");
    setDepartmentFilter("");
    setStartDateFilter("");
    setEndDateFilter("");
    setSearchInput("");
    setDebouncedSearch("");
    setPage(1);
  };

  const tabs: Array<{ value: StatusTab; label: string }> = [
    { value: "ALL", label: "All" },
    { value: "PENDING", label: "Pending" },
    { value: "APPROVED", label: "Approved" },
    { value: "REJECTED", label: "Rejected" },
    { value: "CANCELLED", label: "Cancelled" },
  ];

  return (
    <div className="space-y-6">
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
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Top Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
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
                    : "rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-medium text-muted hover:bg-stone-50 hover:text-foreground"
                }
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {roleMode === "HR" ? (
          <Link
            href="/hr/my-leave"
            className="inline-flex items-center gap-2 rounded-lg bg-editorial-dark px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800"
          >
            <CalendarPlus
              className="h-3.5 w-3.5 text-amber-400"
              aria-hidden="true"
            />
            My Personal Leave →
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => setIsPolicyOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-editorial-dark px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800"
          >
            <Settings2
              className="h-3.5 w-3.5 text-amber-400"
              aria-hidden="true"
            />
            Configure Leave Policies
          </button>
        )}
      </div>

      {/* Summary Stat Cards */}
      {summary && (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <AdminStatCard
            label="Pending Requests"
            value={summary.pendingCount}
            helperText="Awaiting HR approval"
            icon={Clock}
            tone="amber"
          />
          <AdminStatCard
            label="Approved Requests"
            value={summary.approvedCount}
            helperText="Total approved applications"
            icon={CheckCircle2}
            tone="emerald"
          />
          <AdminStatCard
            label="Rejected Requests"
            value={summary.rejectedCount}
            helperText="Declined with reason"
            icon={XCircle}
            tone="slate"
          />
          <AdminStatCard
            label="Currently On Leave"
            value={summary.currentlyOnLeaveCount}
            helperText="Approved leave active today"
            icon={Plane}
            tone="blue"
          />
        </section>
      )}

      {/* Admin Department & Leave Usage Breakdown */}
      {roleMode === "ADMIN" && (departmentSummary.length > 0 || usageByType.length > 0) && (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="rounded-2xl border border-border bg-surface p-5 shadow-xs lg:col-span-6">
            <div className="mb-4 flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-foreground">
                Department-Wise Leave Overview (Today)
              </h2>
            </div>
            <div className="space-y-3">
              {departmentSummary.map((dept) => (
                <div
                  key={dept.id}
                  className="flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3 text-xs"
                >
                  <span className="font-semibold text-foreground">
                    {dept.name}
                  </span>
                  <span className="text-muted">
                    <strong className="text-primary">{dept.onLeaveToday}</strong>{" "}
                    on leave / {dept.totalEmployees} active
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-surface p-5 shadow-xs lg:col-span-6">
            <div className="mb-4 flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-foreground">
                Leave Usage Statistics (Current Year)
              </h2>
            </div>
            <div className="space-y-3">
              {usageByType.map((item) => {
                const pct =
                  item.allocatedDays > 0
                    ? Math.min(
                        100,
                        Math.round((item.usedDays / item.allocatedDays) * 100)
                      )
                    : 0;
                return (
                  <div
                    key={item.leaveTypeId}
                    className="rounded-xl border border-border bg-background p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-foreground">
                        {item.name}
                      </span>
                      <span className="text-muted">
                        Used <strong>{item.usedDays}</strong> /{" "}
                        {item.allocatedDays} days
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-stone-200">
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* Filter Bar */}
      <div className="grid gap-3 rounded-2xl border border-border bg-surface p-4 shadow-xs sm:grid-cols-12">
        <div className="relative sm:col-span-4">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search employee name or email..."
            aria-label="Search leave applications"
            className="block w-full rounded-lg border border-border bg-background py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-slate-400 focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <div className="sm:col-span-2">
          <select
            value={leaveTypeFilter}
            onChange={(e) => {
              setIsLoading(true);
              setLeaveTypeFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by leave type"
            className="block w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            <option value="">All Leave Types</option>
            {leaveTypes.map((lt) => (
              <option key={lt.id} value={lt.id}>
                {lt.name}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <select
            value={departmentFilter}
            onChange={(e) => {
              setIsLoading(true);
              setDepartmentFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by department"
            className="block w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            <option value="">All Departments</option>
            {departments.map((dept) => (
              <option key={dept.id} value={dept.id}>
                {dept.name}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <input
            type="date"
            value={startDateFilter}
            onChange={(e) => {
              setIsLoading(true);
              setStartDateFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Start date filter"
            title="From Date"
            className="block w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <div className="sm:col-span-2">
          <input
            type="date"
            value={endDateFilter}
            onChange={(e) => {
              setIsLoading(true);
              setEndDateFilter(e.target.value);
              setPage(1);
            }}
            aria-label="End date filter"
            title="To Date"
            className="block w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
      </div>

      {hasInvalidDateRange ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">
          End date cannot be earlier than start date.
        </div>
      ) : isLoading ? (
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
            Try switching filters or clearing search keywords.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-4 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-semibold text-foreground hover:bg-stone-50"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-background text-xs font-semibold uppercase tracking-wider text-muted">
                  <th className="px-5 py-3.5">Applicant</th>
                  <th className="px-5 py-3.5">Leave Type</th>
                  <th className="px-5 py-3.5">Dates &amp; Days</th>
                  <th className="px-5 py-3.5">Reason</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {requests.map((item) => {
                  const isOwnRequest = currentUser?.id === item.userId;
                  const canHrReview =
                    roleMode === "HR" &&
                    item.status === "PENDING" &&
                    !isOwnRequest;
                  const isRowBusy = processingId === item.id;

                  return (
                    <tr key={item.id} className="hover:bg-stone-50/70">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-foreground">
                          {item.user?.name ?? "User"}
                          {isOwnRequest ? " (You)" : ""}
                        </p>
                        <p className="text-xs text-muted">
                          {item.user?.department?.name ?? "Unassigned"} ·{" "}
                          {item.user?.designation ?? item.user?.role ?? ""}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <LeaveTypeBadge leaveType={item.leaveType} />
                      </td>
                      <td className="px-5 py-4 text-xs text-foreground">
                        <p className="font-medium">
                          {formatShortDate(item.startDate)} –{" "}
                          {formatShortDate(item.endDate)}
                        </p>
                        <p className="text-muted">
                          {item.totalDays}{" "}
                          {item.totalDays === 1 ? "day" : "days"}
                        </p>
                      </td>
                      <td className="max-w-[230px] px-5 py-4 text-xs text-muted">
                        <p className="line-clamp-2">{item.reason}</p>
                        {item.status === "REJECTED" && item.rejectionReason && (
                          <p className="mt-1 text-[11px] font-medium text-red-700">
                            Rejected: {item.rejectionReason}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <LeaveStatusBadge status={item.status} />
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedDetailId(item.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-medium text-foreground hover:bg-stone-50"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            View
                          </button>

                          {canHrReview ? (
                            <>
                              <button
                                type="button"
                                disabled={Boolean(processingId)}
                                onClick={() => void handleApprove(item)}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                              >
                                {isRowBusy ? (
                                  <Loader2
                                    className="h-3 w-3 animate-spin"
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
                                disabled={Boolean(processingId)}
                                onClick={() => setRejectTarget(item)}
                                className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60"
                              >
                                <XCircle
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                Reject
                              </button>
                            </>
                          ) : (
                            roleMode === "HR" &&
                            item.status === "PENDING" &&
                            isOwnRequest && (
                              <span className="text-[11px] font-medium text-muted">
                                Self-approval blocked
                              </span>
                            )
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col items-center justify-between gap-3 border-t border-border bg-background px-5 py-3.5 sm:flex-row">
            <p className="text-xs text-muted">
              Showing{" "}
              <span className="font-semibold text-foreground">
                {(pagination.page - 1) * pagination.limit + 1}
              </span>
              –
              <span className="font-semibold text-foreground">
                {Math.min(pagination.page * pagination.limit, pagination.total)}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-foreground">
                {pagination.total}
              </span>{" "}
              requests
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => {
                  setIsLoading(true);
                  setPage(pagination.page - 1);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground hover:bg-stone-50 disabled:opacity-50"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Previous
              </button>
              <span className="text-xs text-muted">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => {
                  setIsLoading(true);
                  setPage(pagination.page + 1);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground hover:bg-stone-50 disabled:opacity-50"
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

      {selectedDetailId && (
        <LeaveDetailModal
          leaveId={selectedDetailId}
          onClose={() => setSelectedDetailId(null)}
        />
      )}

      {isPolicyOpen && (
        <LeavePolicyModal
          leaveTypes={leaveTypes}
          onClose={() => setIsPolicyOpen(false)}
          onSuccess={handlePolicyUpdated}
        />
      )}
    </div>
  );
}
