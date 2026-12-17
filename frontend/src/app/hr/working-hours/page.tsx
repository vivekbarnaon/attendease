"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  Loader2,
  RotateCcw,
  Search,
  Timer,
  Users,
} from "lucide-react";
import { AdminStatCard } from "@/components/admin/AdminStatCard";
import { DepartmentHoursChart } from "@/components/charts/DepartmentHoursChart";
import { EmployeeWorkingHoursModal } from "@/components/charts/EmployeeWorkingHoursModal";
import { PolicySummaryBanner } from "@/components/charts/PolicySummaryBanner";
import {
  WorkingHoursBarChart,
  type WorkingHoursChartBar,
} from "@/components/charts/WorkingHoursBarChart";
import { HrShell } from "@/components/hr/HrShell";
import { extractApiErrorMessage } from "@/lib/axios";
import { formatDurationMinutes, formatShortDate } from "@/lib/format";
import {
  downloadReportCsv,
  getWorkforceWorkingHours,
} from "@/services/working-hours.service";
import type { WorkforceWorkingHoursData } from "@/types/reports.types";

export default function HrWorkingHoursPage() {
  return (
    <HrShell>
      <HrWorkingHoursContent />
    </HrShell>
  );
}

function HrWorkingHoursContent() {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);

  const [data, setData] = useState<WorkforceWorkingHoursData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(
    null
  );
  const [isExporting, setIsExporting] = useState(false);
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

    async function load() {
      setIsLoading(true);
      try {
        const res = await getWorkforceWorkingHours({
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          departmentId: departmentId || undefined,
          search: debouncedSearch || undefined,
          page,
          limit: 15,
        });
        if (!active) return;
        setData(res);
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
  }, [
    startDate,
    endDate,
    departmentId,
    debouncedSearch,
    page,
    reloadTick,
    hasInvalidDateRange,
  ]);

  const handleReset = () => {
    setStartDate("");
    setEndDate("");
    setDepartmentId("");
    setSearchInput("");
    setDebouncedSearch("");
    setPage(1);
    setFeedback(null);
  };

  const handleExportCsv = async () => {
    if (isExporting || hasInvalidDateRange) return;
    setFeedback(null);
    setIsExporting(true);
    try {
      const filename = await downloadReportCsv("working-hours", {
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        departmentId: departmentId || undefined,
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
      setIsExporting(false);
    }
  };

  const dailyBars: WorkingHoursChartBar[] =
    data?.dailySeries.slice(-21).map((point) => ({
      label: point.date.slice(8),
      subLabel: point.date.slice(5, 7),
      minutes: point.workingMinutes,
      tooltip: `${point.date}: ${formatDurationMinutes(point.workingMinutes)} across ${point.completedCount ?? 0} log(s)`,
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

      {/* Filter Bar */}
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
              {data?.departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name}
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

            {(startDate || endDate || departmentId || searchInput) && (
              <button
                type="button"
                onClick={handleReset}
                className="h-10 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-foreground hover:bg-stone-50"
              >
                Reset
              </button>
            )}
          </div>

          <button
            type="button"
            disabled={isExporting || hasInvalidDateRange}
            onClick={() => void handleExportCsv()}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
          >
            {isExporting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            Export Working Hours CSV
          </button>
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
      ) : error || !data ? (
        <div className="rounded-2xl border border-red-200 bg-surface p-8 text-center shadow-xs">
          <AlertCircle className="mx-auto h-7 w-7 text-red-600" />
          <h2 className="mt-3 text-base font-semibold text-foreground">
            Unable to load workforce working hours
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
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <AdminStatCard
              label="Total Workforce Hours"
              value={formatDurationMinutes(data.summary.totalWorkforceMinutes)}
              helperText={`${formatShortDate(data.startDate)} – ${formatShortDate(data.endDate)} (${data.summary.totalCompletedLogs} completed logs)`}
              icon={Timer}
              tone="blue"
            />
            <AdminStatCard
              label="Avg Hours / Employee"
              value={formatDurationMinutes(
                data.summary.averageMinutesPerEmployee
              )}
              helperText={`Across ${data.summary.scopedStaffCount} active staff in scope`}
              icon={Users}
              tone="emerald"
            />
            <AdminStatCard
              label="Avg Hours / Completed Day"
              value={formatDurationMinutes(data.summary.averageMinutesPerLog)}
              helperText="Net duration after configured break policy"
              icon={Clock}
              tone="slate"
            />
            <AdminStatCard
              label="Incomplete / Active Sessions"
              value={data.summary.incompleteSessionsCount}
              helperText="Excluded from completed working-hour totals"
              icon={AlertCircle}
              tone="amber"
            />
          </section>

          <PolicySummaryBanner policySummary={data.policySummary} />

          <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <WorkingHoursBarChart
              title="Daily Workforce Working Hours"
              subtitle="Completed working hours summed per day across scoped employees"
              bars={dailyBars}
            />
            <DepartmentHoursChart
              title="Department-Wise Working Hours"
              subtitle="Comparison across departments within active filter"
              departments={data.departmentSummary}
            />
          </section>

          {/* Employee Table */}
          <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-6 py-4">
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Employee Working-Hour Breakdown
                </h2>
                <p className="text-xs text-muted">
                  Click Details to inspect day-by-day check-in/out logs
                </p>
              </div>
              <span className="text-xs font-medium text-muted">
                {data.pagination.total} employee(s)
              </span>
            </div>

            {data.employees.length === 0 ? (
              <div className="py-14 text-center text-sm text-muted">
                No employees match the current search or department filters.
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[840px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-border bg-background text-xs font-semibold uppercase tracking-wider text-muted">
                        <th className="px-5 py-3.5">Employee</th>
                        <th className="px-5 py-3.5">Department</th>
                        <th className="px-5 py-3.5">Completed Days</th>
                        <th className="px-5 py-3.5">Incomplete</th>
                        <th className="px-5 py-3.5">Late Days</th>
                        <th className="px-5 py-3.5">Total Hours</th>
                        <th className="px-5 py-3.5">Avg / Day</th>
                        <th className="px-5 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {data.employees.map((emp) => (
                        <tr key={emp.userId} className="hover:bg-stone-50/70">
                          <td className="px-5 py-3.5">
                            <p className="font-semibold text-foreground">
                              {emp.name}
                            </p>
                            <p className="text-xs text-muted">
                              {emp.email} · {emp.role}
                            </p>
                          </td>
                          <td className="px-5 py-3.5 text-xs text-foreground">
                            <p className="font-medium">
                              {emp.department?.name ?? "Unassigned"}
                            </p>
                            <p className="text-muted">
                              {emp.designation ?? "—"}
                            </p>
                          </td>
                          <td className="px-5 py-3.5 font-medium text-foreground">
                            {emp.completedDays}
                          </td>
                          <td className="px-5 py-3.5 text-muted">
                            {emp.incompleteSessions}
                          </td>
                          <td className="px-5 py-3.5 text-muted">
                            {emp.lateDays ?? 0}
                          </td>
                          <td className="px-5 py-3.5 font-semibold text-foreground">
                            {formatDurationMinutes(emp.totalWorkingMinutes)}
                          </td>
                          <td className="px-5 py-3.5 text-foreground">
                            {formatDurationMinutes(emp.averageMinutesPerDay)}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => setSelectedEmployeeId(emp.userId)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-stone-50"
                            >
                              <Eye className="h-3.5 w-3.5 text-primary" />
                              Details
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center justify-between border-t border-border px-5 py-3.5 text-xs text-muted">
                  <span>
                    Page {data.pagination.page} of {data.pagination.totalPages} (
                    {data.pagination.total} employee
                    {data.pagination.total === 1 ? "" : "s"})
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
                      disabled={page >= data.pagination.totalPages}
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

      {selectedEmployeeId && (
        <EmployeeWorkingHoursModal
          employeeId={selectedEmployeeId}
          startDate={startDate || undefined}
          endDate={endDate || undefined}
          onClose={() => setSelectedEmployeeId(null)}
        />
      )}
    </div>
  );
}
