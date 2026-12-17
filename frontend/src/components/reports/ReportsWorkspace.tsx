"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  BarChart3,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  Loader2,
  RotateCcw,
  Search,
  Timer,
  Users,
} from "lucide-react";
import { AdminStatCard } from "@/components/admin/AdminStatCard";
import { AttendancePolicyModal } from "@/components/attendance/AttendancePolicyModal";
import { AttendanceReportTrendChart } from "@/components/charts/AttendanceReportTrendChart";
import { DepartmentHoursChart } from "@/components/charts/DepartmentHoursChart";
import { PolicySummaryBanner } from "@/components/charts/PolicySummaryBanner";
import {
  WorkingHoursBarChart,
  type WorkingHoursChartBar,
} from "@/components/charts/WorkingHoursBarChart";
import { AttendanceStatusBadge } from "@/components/hr/hr-badges";
import { extractApiErrorMessage } from "@/lib/axios";
import {
  formatDurationMinutes,
  formatShortDate,
  formatTime,
} from "@/lib/format";
import { getAttendancePolicy } from "@/services/attendance.service";
import {
  downloadReportCsv,
  getAttendanceReport,
  getWorkingHoursReport,
} from "@/services/working-hours.service";
import type { AttendancePolicy, AttendanceStatus } from "@/types/hr.types";
import type {
  AttendanceReportData,
  WorkingHoursReportData,
} from "@/types/reports.types";

const STATUS_OPTIONS: Array<{ value: "" | AttendanceStatus; label: string }> = [
  { value: "", label: "All Statuses" },
  { value: "PRESENT", label: "Present" },
  { value: "LATE", label: "Late" },
  { value: "HALF_DAY", label: "Half Day" },
  { value: "ON_LEAVE", label: "On Leave" },
  { value: "ABSENT", label: "Absent" },
  { value: "PENDING", label: "Pending" },
];

export function ReportsWorkspace({
  roleMode,
}: {
  roleMode: "ADMIN" | "HR";
}) {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [status, setStatus] = useState<"" | AttendanceStatus>("");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);

  const [attendanceReport, setAttendanceReport] =
    useState<AttendanceReportData | null>(null);
  const [workingHoursReport, setWorkingHoursReport] =
    useState<WorkingHoursReportData | null>(null);
  const [policy, setPolicy] = useState<AttendancePolicy | null>(null);
  const [isPolicyOpen, setIsPolicyOpen] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exportingType, setExportingType] = useState<
    "attendance" | "working-hours" | null
  >(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const hasInvalidDateRange = Boolean(
    startDate && endDate && endDate < startDate
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (hasInvalidDateRange) return;
    let active = true;

    async function loadReports() {
      setIsLoading(true);
      try {
        const filters = {
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          departmentId: departmentId || undefined,
          status: status || undefined,
          search: debouncedSearch || undefined,
          page,
          limit: 15,
        };

        const [attRes, whRes, policyRes] = await Promise.all([
          getAttendanceReport(filters),
          getWorkingHoursReport(filters),
          roleMode === "ADMIN" ? getAttendancePolicy() : Promise.resolve(null),
        ]);

        if (!active) return;
        setAttendanceReport(attRes);
        setWorkingHoursReport(whRes);
        setPolicy(policyRes);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(extractApiErrorMessage(err));
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadReports();
    return () => {
      active = false;
    };
  }, [
    startDate,
    endDate,
    departmentId,
    status,
    debouncedSearch,
    page,
    reloadTick,
    hasInvalidDateRange,
    roleMode,
  ]);

  const handleResetFilters = () => {
    setStartDate("");
    setEndDate("");
    setDepartmentId("");
    setStatus("");
    setSearchInput("");
    setDebouncedSearch("");
    setPage(1);
    setFeedback(null);
  };

  const handleExportCsv = async (type: "attendance" | "working-hours") => {
    if (hasInvalidDateRange || exportingType) return;
    setFeedback(null);
    setExportingType(type);
    try {
      const filename = await downloadReportCsv(type, {
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        departmentId: departmentId || undefined,
        status: status || undefined,
        search: debouncedSearch || undefined,
      });
      setFeedback({
        type: "success",
        message: `Downloaded ${filename} successfully.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: extractApiErrorMessage(err),
      });
    } finally {
      setExportingType(null);
    }
  };

  const weeklyTrendBars: WorkingHoursChartBar[] =
    workingHoursReport?.weeklySeries.map((week) => ({
      label: week.weekStart.slice(5),
      subLabel: `${week.completedLogs} logs`,
      minutes: week.totalWorkingMinutes,
      tooltip: `${week.weekStart} to ${week.weekEnd}: ${formatDurationMinutes(week.totalWorkingMinutes)} (${week.completedLogs} logs)`,
    })) ?? [];

  const monthlyTrendBars: WorkingHoursChartBar[] =
    attendanceReport?.monthlyStats.map((item) => ({
      label: item.month,
      subLabel: `${item.completedLogs} logs`,
      minutes: item.totalWorkingMinutes,
      tooltip: `${item.month}: ${formatDurationMinutes(item.totalWorkingMinutes)} (${item.presentLogs} present, ${item.lateLogs} late)`,
    })) ?? [];

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Filter Bar & CSV Export */}
      <section className="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search employee name or email..."
                className="h-10 w-60 rounded-xl border border-border bg-background pr-3 pl-9 text-sm text-foreground focus:border-primary focus:bg-surface focus:outline-none"
              />
            </div>

            <select
              value={departmentId}
              onChange={(e) => {
                setDepartmentId(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by department"
              className="h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
            >
              <option value="">All Departments</option>
              {attendanceReport?.departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name}
                </option>
              ))}
            </select>

            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as "" | AttendanceStatus);
                setPage(1);
              }}
              aria-label="Filter by attendance status"
              className="h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.label} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <input
              type="date"
              aria-label="Start date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              className="h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
            />
            <input
              type="date"
              aria-label="End date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className="h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
            />

            {(startDate || endDate || departmentId || status || searchInput) && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="h-10 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-foreground hover:bg-stone-50"
              >
                Reset
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={Boolean(exportingType) || hasInvalidDateRange}
              onClick={() => void handleExportCsv("working-hours")}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 text-xs font-semibold text-foreground hover:bg-stone-50 disabled:opacity-60"
            >
              {exportingType === "working-hours" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5 text-primary" />
              )}
              Export Hours CSV
            </button>

            <button
              type="button"
              disabled={Boolean(exportingType) || hasInvalidDateRange}
              onClick={() => void handleExportCsv("attendance")}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
            >
              {exportingType === "attendance" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              Export Attendance CSV
            </button>
          </div>
        </div>

        {hasInvalidDateRange && (
          <p className="text-xs font-medium text-red-600">
            End date cannot be earlier than start date.
          </p>
        )}
      </section>

      {isLoading ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-32 animate-pulse rounded-2xl border border-border bg-surface"
              />
            ))}
          </div>
          <div className="h-72 animate-pulse rounded-2xl border border-border bg-surface" />
        </div>
      ) : error || !attendanceReport || !workingHoursReport ? (
        <div className="rounded-2xl border border-red-200 bg-surface p-8 text-center shadow-xs">
          <AlertCircle className="mx-auto h-7 w-7 text-red-600" />
          <h2 className="mt-3 text-base font-semibold text-foreground">
            Unable to load reports
          </h2>
          <p className="mt-1 text-sm text-muted">
            {error ?? "Unexpected empty response."}
          </p>
          <button
            type="button"
            onClick={() => setReloadTick((prev) => prev + 1)}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover"
          >
            <RotateCcw className="h-4 w-4" />
            Retry
          </button>
        </div>
      ) : (
        <>
          {/* KPI Cards */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <AdminStatCard
              label="Total Working Hours"
              value={formatDurationMinutes(
                workingHoursReport.summary.totalCompletedMinutes
              )}
              helperText={`${workingHoursReport.summary.totalCompletedLogs} completed shift(s) · ${workingHoursReport.summary.incompleteSessionsCount} incomplete`}
              icon={Timer}
              tone="blue"
            />
            <AdminStatCard
              label="Avg Working Hours"
              value={formatDurationMinutes(
                workingHoursReport.summary.averageMinutesPerEmployee
              )}
              helperText={`Avg ${formatDurationMinutes(
                workingHoursReport.summary.averageMinutesPerCompletedDay
              )} per completed workday`}
              icon={Clock3}
              tone="emerald"
            />
            <AdminStatCard
              label="Attendance Logs"
              value={attendanceReport.summary.totalLogs}
              helperText={`Present: ${attendanceReport.summary.presentCount} · Half-Day: ${attendanceReport.summary.halfDayCount} · Leave: ${attendanceReport.summary.onLeaveCount}`}
              icon={Users}
              tone="slate"
            />
            <AdminStatCard
              label="Late Arrivals"
              value={attendanceReport.summary.lateCount}
              helperText={`Across ${formatShortDate(attendanceReport.startDate)} – ${formatShortDate(attendanceReport.endDate)}`}
              icon={CalendarClock}
              tone="amber"
            />
          </section>

          <PolicySummaryBanner
            policySummary={attendanceReport.policySummary}
            onConfigure={
              roleMode === "ADMIN" && policy
                ? () => setIsPolicyOpen(true)
                : undefined
            }
          />

          {/* Trend Charts Row 1 */}
          <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <AttendanceReportTrendChart
              title="Daily Attendance Trend"
              subtitle="Live daily attendance status distribution across the selected range"
              data={attendanceReport.dailyTrends}
              mode="attendance"
            />
            <AttendanceReportTrendChart
              title="Late Arrival Trend"
              subtitle="Daily count of late check-ins per configured grace policy"
              data={attendanceReport.dailyTrends}
              mode="late"
            />
          </section>

          {/* Trend Charts Row 2 */}
          <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <WorkingHoursBarChart
              title="Weekly Working Hours Trend"
              subtitle="Completed working hours grouped by Monday–Sunday weeks"
              bars={weeklyTrendBars}
              emptyMessage="No completed shifts recorded in this period."
            />
            <WorkingHoursBarChart
              title="Monthly Working Hours Trend"
              subtitle="Calendar year monthly completed working hours"
              bars={monthlyTrendBars}
              emptyMessage="No monthly working-hour logs available yet."
            />
          </section>

          {/* Department Comparison + Monthly Stats */}
          <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <DepartmentHoursChart
              title="Department-Wise Working-Hour Comparison"
              subtitle="Total and per-member average working hours by department"
              departments={workingHoursReport.departmentComparison}
            />

            <div className="rounded-2xl border border-border bg-surface p-6 shadow-xs">
              <div className="mb-4 flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-foreground">
                    Monthly Attendance Statistics
                  </h3>
                  <p className="mt-0.5 text-xs text-muted">
                    Aggregated monthly attendance &amp; completed hours for{" "}
                    {attendanceReport.startDate.slice(0, 4)}
                  </p>
                </div>
                <BarChart3 className="h-5 w-5 text-muted" aria-hidden="true" />
              </div>

              {attendanceReport.monthlyStats.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted">
                  No monthly statistics available for this year yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-border text-[11px] font-semibold uppercase tracking-wider text-muted">
                        <th className="py-2.5 pr-3">Month</th>
                        <th className="px-3 py-2.5">Logs</th>
                        <th className="px-3 py-2.5">Present</th>
                        <th className="px-3 py-2.5">Late</th>
                        <th className="px-3 py-2.5">Half Day</th>
                        <th className="py-2.5 pl-3 text-right">
                          Completed Hours
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {attendanceReport.monthlyStats.map((m) => (
                        <tr key={m.month}>
                          <td className="py-2.5 pr-3 font-semibold text-foreground">
                            {m.month}
                          </td>
                          <td className="px-3 py-2.5 text-muted">
                            {m.totalLogs}
                          </td>
                          <td className="px-3 py-2.5 text-emerald-700 font-medium">
                            {m.presentLogs}
                          </td>
                          <td className="px-3 py-2.5 text-orange-700 font-medium">
                            {m.lateLogs}
                          </td>
                          <td className="px-3 py-2.5 text-amber-700 font-medium">
                            {m.halfDayLogs}
                          </td>
                          <td className="py-2.5 pl-3 text-right font-semibold text-foreground">
                            {formatDurationMinutes(m.totalWorkingMinutes)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>

          {/* Detailed Attendance Report Table */}
          <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-6 py-4">
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Detailed Attendance &amp; Working-Hour Logs
                </h2>
                <p className="text-xs text-muted">
                  Server-verified check-in, check-out, session completion, and
                  net duration
                </p>
              </div>
              <span className="text-xs font-medium text-muted">
                {attendanceReport.pagination.total} matching log(s)
              </span>
            </div>

            {attendanceReport.records.length === 0 ? (
              <div className="py-14 text-center text-sm text-muted">
                No matching attendance records found for this filter set.
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[840px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-border bg-background text-xs font-semibold uppercase tracking-wider text-muted">
                        <th className="px-5 py-3.5">Employee</th>
                        <th className="px-5 py-3.5">Date</th>
                        <th className="px-5 py-3.5">Check-In</th>
                        <th className="px-5 py-3.5">Check-Out</th>
                        <th className="px-5 py-3.5">Session</th>
                        <th className="px-5 py-3.5">Net Hours</th>
                        <th className="px-5 py-3.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {attendanceReport.records.map((rec) => (
                        <tr key={rec.id} className="hover:bg-stone-50/70">
                          <td className="px-5 py-3.5">
                            <p className="font-semibold text-foreground">
                              {rec.user?.name ?? "User"}
                            </p>
                            <p className="text-xs text-muted">
                              {rec.user?.department?.name ?? "Unassigned"} ·{" "}
                              {rec.user?.designation ?? rec.user?.role ?? ""}
                            </p>
                          </td>
                          <td className="px-5 py-3.5 text-foreground">
                            {formatShortDate(rec.date)}
                          </td>
                          <td className="px-5 py-3.5 text-muted">
                            {formatTime(rec.checkIn)}
                          </td>
                          <td className="px-5 py-3.5 text-muted">
                            {formatTime(rec.checkOut)}
                          </td>
                          <td className="px-5 py-3.5">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                rec.isCompleted
                                  ? "bg-emerald-50 text-emerald-700"
                                  : rec.sessionState === "ACTIVE"
                                    ? "bg-orange-50 text-accent-orange"
                                    : "bg-amber-50 text-amber-700"
                              }`}
                            >
                              {rec.sessionState}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 font-semibold text-foreground">
                            {rec.isCompleted
                              ? formatDurationMinutes(rec.completedMinutes)
                              : rec.liveElapsedMinutes !== null
                                ? `${formatDurationMinutes(rec.liveElapsedMinutes)} (live)`
                                : "Incomplete"}
                          </td>
                          <td className="px-5 py-3.5">
                            <AttendanceStatusBadge status={rec.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center justify-between border-t border-border px-5 py-3.5 text-xs text-muted">
                  <span>
                    Page {attendanceReport.pagination.page} of{" "}
                    {attendanceReport.pagination.totalPages} (
                    {attendanceReport.pagination.total} record
                    {attendanceReport.pagination.total === 1 ? "" : "s"})
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 font-semibold text-foreground hover:bg-stone-50 disabled:opacity-50"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      Prev
                    </button>
                    <button
                      type="button"
                      disabled={page >= attendanceReport.pagination.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                      className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 font-semibold text-foreground hover:bg-stone-50 disabled:opacity-50"
                    >
                      Next
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </>
            )}
          </section>
        </>
      )}

      {isPolicyOpen && policy && (
        <AttendancePolicyModal
          policy={policy}
          onClose={() => setIsPolicyOpen(false)}
          onSuccess={(msg) => {
            setFeedback({ type: "success", message: msg });
            setReloadTick((prev) => prev + 1);
          }}
        />
      )}
    </div>
  );
}
