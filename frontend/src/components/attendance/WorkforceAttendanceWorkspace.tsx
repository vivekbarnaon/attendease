"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Building2,
  CalendarCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  Eye,
  Loader2,
  Plane,
  RotateCcw,
  Search,
  Settings2,
  UserCheck,
  UserX,
  X,
} from "lucide-react";
import { AdminStatCard } from "@/components/admin/AdminStatCard";
import { AttendanceCorrectionModal } from "@/components/attendance/AttendanceCorrectionModal";
import { AttendanceDetailModal } from "@/components/attendance/AttendanceDetailModal";
import { AttendancePolicyModal } from "@/components/attendance/AttendancePolicyModal";
import { AttendanceStatusBadge } from "@/components/hr/hr-badges";
import { useAuth } from "@/hooks/useAuth";
import { extractApiErrorMessage } from "@/lib/axios";
import {
  formatDurationMinutes,
  formatShortDate,
  formatTime,
} from "@/lib/format";
import { getWorkforceAttendance } from "@/services/hr.service";
import type { PaginationMeta } from "@/types/admin.types";
import type { DepartmentSummary } from "@/types/auth.types";
import type {
  AttendanceDepartmentSummary,
  AttendancePolicy,
  AttendanceRecord,
  AttendanceStatus,
  AttendanceSummaryStats,
} from "@/types/hr.types";

const DEFAULT_PAGINATION: PaginationMeta = {
  total: 0,
  page: 1,
  limit: 15,
  totalPages: 1,
};

interface WorkforceAttendanceWorkspaceProps {
  roleMode: "HR" | "ADMIN";
}

export function WorkforceAttendanceWorkspace({
  roleMode,
}: WorkforceAttendanceWorkspaceProps) {
  const { user } = useAuth();

  const [startDateFilter, setStartDateFilter] = useState("");
  const [endDateFilter, setEndDateFilter] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | AttendanceStatus>("");
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);

  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [departments, setDepartments] = useState<DepartmentSummary[]>([]);
  const [summary, setSummary] = useState<AttendanceSummaryStats | null>(null);
  const [summaryDate, setSummaryDate] = useState<string>("");
  const [departmentSummary, setDepartmentSummary] = useState<
    AttendanceDepartmentSummary[]
  >([]);
  const [policy, setPolicy] = useState<AttendancePolicy | null>(null);
  const [pagination, setPagination] =
    useState<PaginationMeta>(DEFAULT_PAGINATION);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [selectedDetailId, setSelectedDetailId] = useState<string | null>(null);
  const [correctingRecord, setCorrectingRecord] =
    useState<AttendanceRecord | null>(null);
  const [isPolicyModalOpen, setIsPolicyModalOpen] = useState(false);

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
    if (hasInvalidDateRange) {
      return;
    }

    let active = true;

    async function loadAttendance() {
      try {
        const data = await getWorkforceAttendance({
          startDate: startDateFilter || undefined,
          endDate: endDateFilter || undefined,
          search: debouncedSearch || undefined,
          departmentId: departmentFilter || undefined,
          status: statusFilter || undefined,
          page,
          limit: 15,
        });

        if (active) {
          setRecords(data.records);
          setDepartments(data.departments);
          setSummary(data.summary);
          setSummaryDate(data.summaryDate);
          setDepartmentSummary(data.departmentSummary);
          setPolicy(data.policy);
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

    void loadAttendance();

    return () => {
      active = false;
    };
  }, [
    startDateFilter,
    endDateFilter,
    debouncedSearch,
    departmentFilter,
    statusFilter,
    page,
    reloadTick,
    hasInvalidDateRange,
  ]);

  const handleResetFilters = () => {
    setIsLoading(true);
    setStartDateFilter("");
    setEndDateFilter("");
    setSearchInput("");
    setDebouncedSearch("");
    setDepartmentFilter("");
    setStatusFilter("");
    setPage(1);
  };

  const handleMutationSuccess = (message: string) => {
    setFeedback({ type: "success", message });
    setIsLoading(true);
    setReloadTick((prev) => prev + 1);
  };

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss alert"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {summary && (
        <section
          aria-label="Attendance summary metrics"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <AdminStatCard
            label={
              roleMode === "ADMIN" ? "Present Employees" : "Present (Active)"
            }
            value={summary.presentCount}
            helperText={`On ${formatShortDate(summaryDate)} · ${summary.totalStaff} total active`}
            icon={UserCheck}
            tone="emerald"
          />
          <AdminStatCard
            label="Late Arrivals"
            value={summary.lateCount}
            helperText={
              policy?.workStartTime
                ? `After ${policy.workStartTime} (+${policy.gracePeriodMinutes}m grace)`
                : "Shift start time not set in policy"
            }
            icon={Clock}
            tone="amber"
          />
          <AdminStatCard
            label="Employees On Leave"
            value={summary.onLeaveCount}
            helperText={`Approved leave on ${formatShortDate(summaryDate)}`}
            icon={Plane}
            tone="blue"
          />
          <AdminStatCard
            label="Absent Employees"
            value={summary.absentCount}
            helperText={`Unlogged active staff on ${formatShortDate(summaryDate)}`}
            icon={UserX}
            tone="slate"
          />
        </section>
      )}

      {policy && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-5 py-3.5 text-xs text-muted shadow-xs">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>
              <strong className="text-foreground">Timezone:</strong>{" "}
              {policy.timezone}
            </span>
            <span>
              <strong className="text-foreground">Shift Timing:</strong>{" "}
              {policy.workStartTime
                ? `${policy.workStartTime}${policy.workEndTime ? ` – ${policy.workEndTime}` : ""}`
                : "Flexible / Not configured"}
            </span>
            <span>
              <strong className="text-foreground">Grace:</strong>{" "}
              {policy.gracePeriodMinutes}m
            </span>
            <span>
              <strong className="text-foreground">Half-Day Cutoff:</strong>{" "}
              {policy.minHalfDayMinutes}m
            </span>
            <span>
              <strong className="text-foreground">Break Deduction:</strong>{" "}
              {policy.breakMinutes}m
            </span>
          </div>

          {roleMode === "ADMIN" && (
            <button
              type="button"
              onClick={() => setIsPolicyModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-slate-100"
            >
              <Settings2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Configure Policy
            </button>
          )}
        </section>
      )}

      {roleMode === "ADMIN" && departmentSummary.length > 0 && (
        <section className="rounded-2xl border border-border bg-surface p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Building2
                className="h-4 w-4 text-primary"
                aria-hidden="true"
              />
              <h2 className="text-sm font-semibold text-foreground">
                Department-Wise Attendance Overview ({formatShortDate(summaryDate)})
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {departmentSummary.map((dept) => {
              const rate =
                dept.totalEmployees > 0
                  ? Math.round((dept.presentCount / dept.totalEmployees) * 100)
                  : 0;
              return (
                <div
                  key={dept.id}
                  className="rounded-xl border border-border bg-background p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {dept.name}
                    </p>
                    <span className="text-xs font-semibold text-primary">
                      {dept.presentCount}/{dept.totalEmployees} present
                    </span>
                  </div>
                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-primary transition-all duration-300"
                      style={{ width: `${rate}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-muted">
                    Late: {dept.lateCount} · On Leave: {dept.onLeaveCount} ·
                    Absent: {dept.absentCount}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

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
            aria-label="Search employee attendance"
            className="block w-full rounded-lg border border-border bg-background py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-slate-400 focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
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
            aria-label="Filter from date"
            title="Start Date"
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
            aria-label="Filter to date"
            title="End Date"
            className="block w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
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
          <select
            value={statusFilter}
            onChange={(e) => {
              setIsLoading(true);
              setStatusFilter(e.target.value as "" | AttendanceStatus);
              setPage(1);
            }}
            aria-label="Filter by attendance status"
            className="block w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            <option value="">All Status</option>
            <option value="PRESENT">Present</option>
            <option value="LATE">Late</option>
            <option value="HALF_DAY">Half Day</option>
            <option value="ABSENT">Absent</option>
            <option value="ON_LEAVE">On Leave</option>
            <option value="PENDING">Pending</option>
          </select>
        </div>
      </div>

      {hasInvalidDateRange ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">
          End date cannot be earlier than start date. Please adjust your date
          range filter.
        </div>
      ) : isLoading ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface py-16 shadow-xs">
          <Loader2
            className="h-6 w-6 animate-spin text-primary"
            aria-hidden="true"
          />
          <p className="mt-3 text-sm text-muted">
            Loading attendance records...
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
      ) : records.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-10 text-center shadow-xs">
          <CalendarCheck
            className="mx-auto h-8 w-8 text-slate-400"
            aria-hidden="true"
          />
          <h2 className="mt-3 text-base font-semibold text-foreground">
            No attendance records found
          </h2>
          <p className="mt-1 text-sm text-muted">
            No check-in logs match your current filters yet.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-4 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-semibold text-foreground hover:bg-slate-50"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-background text-xs font-semibold uppercase tracking-wider text-muted">
                  <th className="px-5 py-3.5">Employee</th>
                  <th className="px-5 py-3.5">Department</th>
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5">Check-In</th>
                  <th className="px-5 py-3.5">Check-Out</th>
                  <th className="px-5 py-3.5">Working Hours</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {records.map((row) => {
                  const isSelfHrRow =
                    roleMode === "HR" && row.userId === user?.id;
                  return (
                    <tr
                      key={row.id}
                      className="transition-colors hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold text-foreground">
                          {row.user?.name ?? "User"}
                        </p>
                        <p className="text-xs text-muted">
                          {row.user?.email ?? "—"}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-sm text-foreground">
                        {row.user?.department?.name ?? "Unassigned"}
                      </td>
                      <td className="px-5 py-4 text-xs text-muted">
                        {formatShortDate(row.date)}
                      </td>
                      <td className="px-5 py-4 text-xs font-medium text-foreground">
                        {formatTime(row.checkIn)}
                      </td>
                      <td className="px-5 py-4 text-xs font-medium text-foreground">
                        {formatTime(row.checkOut)}
                      </td>
                      <td className="px-5 py-4 text-xs font-semibold text-foreground">
                        {formatDurationMinutes(row.workingMinutes)}
                      </td>
                      <td className="px-5 py-4">
                        <AttendanceStatusBadge status={row.status} />
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedDetailId(row.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-medium text-foreground hover:bg-slate-50"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            View
                          </button>
                          <button
                            type="button"
                            disabled={isSelfHrRow}
                            title={
                              isSelfHrRow
                                ? "HR users cannot manually modify their own attendance"
                                : "Manual attendance correction"
                            }
                            onClick={() => setCorrectingRecord(row)}
                            className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-medium text-primary hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Edit3
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            Correct
                          </button>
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
              records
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
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground hover:bg-slate-50 disabled:opacity-50"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedDetailId && (
        <AttendanceDetailModal
          attendanceId={selectedDetailId}
          onClose={() => setSelectedDetailId(null)}
        />
      )}

      {correctingRecord && (
        <AttendanceCorrectionModal
          record={correctingRecord}
          onClose={() => setCorrectingRecord(null)}
          onSuccess={handleMutationSuccess}
        />
      )}

      {isPolicyModalOpen && policy && (
        <AttendancePolicyModal
          policy={policy}
          onClose={() => setIsPolicyModalOpen(false)}
          onSuccess={handleMutationSuccess}
        />
      )}
    </div>
  );
}
