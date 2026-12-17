"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CalendarDays,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Loader2,
  RotateCcw,
  Timer,
} from "lucide-react";
import {
  WorkingHoursBarChart,
  type WorkingHoursChartBar,
} from "@/components/charts/WorkingHoursBarChart";
import { PolicySummaryBanner } from "@/components/charts/PolicySummaryBanner";
import { EmployeeShell } from "@/components/employee/EmployeeShell";
import { AttendanceStatusBadge } from "@/components/hr/hr-badges";
import { extractApiErrorMessage } from "@/lib/axios";
import {
  formatDurationMinutes,
  formatShortDate,
  formatTime,
} from "@/lib/format";
import {
  downloadReportCsv,
  getPersonalDailyWorkingHours,
  getPersonalMonthlyWorkingHours,
  getPersonalWeeklyWorkingHours,
} from "@/services/working-hours.service";
import type {
  PersonalDailyWorkingHoursData,
  PersonalMonthlyWorkingHoursData,
  PersonalWeeklyWorkingHoursData,
} from "@/types/reports.types";

const WEEKDAY_SHORT: Record<number, string> = {
  1: "Mon",
  2: "Tue",
  3: "Wed",
  4: "Thu",
  5: "Fri",
  6: "Sat",
  7: "Sun",
};

export default function EmployeeWorkingHoursPage() {
  return (
    <EmployeeShell>
      <EmployeeWorkingHoursContent />
    </EmployeeShell>
  );
}

function EmployeeWorkingHoursContent() {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);

  const [daily, setDaily] = useState<PersonalDailyWorkingHoursData | null>(
    null
  );
  const [weekly, setWeekly] = useState<PersonalWeeklyWorkingHoursData | null>(
    null
  );
  const [monthly, setMonthly] =
    useState<PersonalMonthlyWorkingHoursData | null>(null);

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
    if (hasInvalidDateRange) return;
    let active = true;

    async function loadData() {
      setIsLoading(true);
      try {
        const [dailyRes, weeklyRes, monthlyRes] = await Promise.all([
          getPersonalDailyWorkingHours(),
          getPersonalWeeklyWorkingHours(),
          getPersonalMonthlyWorkingHours({
            startDate: startDate || undefined,
            endDate: endDate || undefined,
            page,
            limit: 15,
          }),
        ]);

        if (!active) return;
        setDaily(dailyRes);
        setWeekly(weeklyRes);
        setMonthly(monthlyRes);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(extractApiErrorMessage(err));
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadData();
    return () => {
      active = false;
    };
  }, [startDate, endDate, page, reloadTick, hasInvalidDateRange]);

  const handleResetFilters = () => {
    setStartDate("");
    setEndDate("");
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
      });
      setFeedback({
        type: "success",
        message: `Exported ${filename} successfully.`,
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

  const weeklyBars: WorkingHoursChartBar[] =
    weekly?.days.map((day) => ({
      label: WEEKDAY_SHORT[day.isoWeekday] ?? day.date.slice(8),
      subLabel: day.date.slice(5),
      minutes: day.completedMinutes,
      isIncomplete:
        day.sessionState === "ACTIVE" || day.sessionState === "INCOMPLETE",
      tooltip: `${day.date}: ${
        day.isCompleted
          ? `${formatDurationMinutes(day.completedMinutes)} completed`
          : day.liveElapsedMinutes !== null
            ? `${formatDurationMinutes(day.liveElapsedMinutes)} active (incomplete)`
            : day.sessionState
      }`,
    })) ?? [];

  const periodBars: WorkingHoursChartBar[] =
    monthly?.dailySeries.slice(-21).map((point) => ({
      label: point.date.slice(8),
      subLabel: point.date.slice(5, 7),
      minutes: point.workingMinutes,
      isIncomplete:
        point.sessionState === "ACTIVE" || point.sessionState === "INCOMPLETE",
      tooltip: `${point.date}: ${formatDurationMinutes(point.workingMinutes)} (${point.status ?? ""})`,
    })) ?? [];

  const todayCardValue = daily
    ? daily.isCompleted
      ? formatDurationMinutes(daily.completedWorkingMinutes)
      : daily.liveElapsedMinutes !== null
        ? `${formatDurationMinutes(daily.liveElapsedMinutes)} (Active)`
        : "0h 00m"
    : "0h 00m";

  const todayCardHelper = daily
    ? daily.isCompleted
      ? `Completed shift (${formatTime(daily.checkIn)} – ${formatTime(daily.checkOut)})`
      : daily.sessionState === "ACTIVE"
        ? `Live shift since ${formatTime(daily.checkIn)} — excluded from completed totals`
        : daily.sessionState === "ON_LEAVE"
          ? "On approved leave today"
          : "No active or completed shift today"
    : "";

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
      ) : error || !daily || !weekly || !monthly ? (
        <div className="rounded-2xl border border-red-200 bg-surface p-8 text-center shadow-xs">
          <AlertCircle className="mx-auto h-7 w-7 text-red-600" />
          <h2 className="mt-3 text-base font-semibold text-foreground">
            Unable to load working hours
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
          {/* Summary KPI Cards */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <article className="rounded-2xl border border-border bg-surface p-5 shadow-xs">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-muted">
                    Today&apos;s Duration
                  </p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-foreground">
                    {todayCardValue}
                  </p>
                </div>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-accent-orange">
                  <Clock className="h-5 w-5" />
                </span>
              </div>
              <p className="mt-3 text-xs text-muted">{todayCardHelper}</p>
            </article>

            <article className="rounded-2xl border border-border bg-surface p-5 shadow-xs">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-muted">
                    Weekly Working Hours
                  </p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-foreground">
                    {formatDurationMinutes(
                      weekly.summary.totalCompletedMinutes
                    )}
                  </p>
                </div>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <CalendarDays className="h-5 w-5" />
                </span>
              </div>
              <p className="mt-3 text-xs text-muted">
                {weekly.summary.presentDays} present day(s) · Avg{" "}
                {formatDurationMinutes(
                  weekly.summary.averageMinutesPerCompletedDay
                )}
                /completed day
              </p>
            </article>

            <article className="rounded-2xl border border-border bg-surface p-5 shadow-xs">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-muted">
                    Period Completed Hours
                  </p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-foreground">
                    {formatDurationMinutes(
                      monthly.summary.totalCompletedMinutes
                    )}
                  </p>
                </div>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                  <CalendarRange className="h-5 w-5" />
                </span>
              </div>
              <p className="mt-3 text-xs text-muted">
                Avg{" "}
                {formatDurationMinutes(
                  monthly.summary.averageMinutesPerCompletedDay
                )}
                /day · {monthly.summary.presentDays} present ·{" "}
                {monthly.summary.lateArrivals} late
              </p>
            </article>

            <article className="rounded-2xl border border-border bg-surface p-5 shadow-xs">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-muted">
                    Attendance &amp; Sessions
                  </p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-foreground">
                    {monthly.summary.completedDays} Completed
                  </p>
                </div>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-stone-100 text-foreground">
                  <Timer className="h-5 w-5" />
                </span>
              </div>
              <p className="mt-3 text-xs text-muted">
                Incomplete/Active: {monthly.summary.incompleteSessions} · Absent
                (Policy):{" "}
                {monthly.summary.absentDays !== null
                  ? monthly.summary.absentDays
                  : "Unconfigured"}
              </p>
            </article>
          </section>

          <PolicySummaryBanner policySummary={monthly.policySummary} />

          {/* Charts */}
          <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <WorkingHoursBarChart
              title="This Week's Working Hours"
              subtitle={`${formatShortDate(weekly.weekStart)} – ${formatShortDate(weekly.weekEnd)} (Completed vs active/incomplete dashed)`}
              bars={weeklyBars}
              targetMinutes={weekly.policySummary.expectedDailyMinutes}
            />
            <WorkingHoursBarChart
              title="Period Daily Working Trend"
              subtitle={`${formatShortDate(monthly.startDate)} – ${formatShortDate(monthly.endDate)}`}
              bars={periodBars}
              targetMinutes={monthly.policySummary.expectedDailyMinutes}
            />
          </section>

          {/* Date Filters & CSV Export */}
          <section className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-border bg-surface p-4 shadow-xs">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label
                  htmlFor="emp-wh-start"
                  className="mb-1 block text-xs font-semibold text-foreground"
                >
                  Start Date
                </label>
                <input
                  id="emp-wh-start"
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    setPage(1);
                  }}
                  className="h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="emp-wh-end"
                  className="mb-1 block text-xs font-semibold text-foreground"
                >
                  End Date
                </label>
                <input
                  id="emp-wh-end"
                  type="date"
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    setPage(1);
                  }}
                  className="h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              {(startDate || endDate) && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="h-10 rounded-xl border border-border bg-surface px-3.5 text-xs font-semibold text-foreground hover:bg-stone-50"
                >
                  Reset
                </button>
              )}

              {hasInvalidDateRange && (
                <p className="text-xs font-medium text-red-600">
                  End date cannot be earlier than start date.
                </p>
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
                Export Working Hours CSV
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
          </section>

          {/* Daily Breakdown Table */}
          <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Attendance-Based Working Hour History
                </h2>
                <p className="text-xs text-muted">
                  Only completed shifts count toward net working-hour totals;
                  live and missing check-outs are labeled separately.
                </p>
              </div>
              <Link
                href="/employee/attendance"
                className="text-xs font-semibold text-primary hover:text-primary-hover"
              >
                Open Check-In / Out →
              </Link>
            </div>

            {monthly.records.length === 0 ? (
              <div className="py-14 text-center text-sm text-muted">
                No working-hour records found in this date range.
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-border bg-background text-xs font-semibold uppercase tracking-wider text-muted">
                        <th className="px-5 py-3.5">Date</th>
                        <th className="px-5 py-3.5">Check-In</th>
                        <th className="px-5 py-3.5">Check-Out</th>
                        <th className="px-5 py-3.5">Session State</th>
                        <th className="px-5 py-3.5">Net Hours</th>
                        <th className="px-5 py-3.5">Attendance Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {monthly.records.map((rec) => (
                        <tr key={rec.id} className="hover:bg-stone-50/70">
                          <td className="px-5 py-3.5 font-medium text-foreground">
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
                                    : rec.sessionState === "INCOMPLETE"
                                      ? "bg-amber-50 text-amber-700"
                                      : "bg-stone-100 text-muted"
                              }`}
                            >
                              {rec.sessionState}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 font-semibold text-foreground">
                            {rec.isCompleted
                              ? formatDurationMinutes(rec.completedMinutes)
                              : rec.liveElapsedMinutes !== null
                                ? `${formatDurationMinutes(rec.liveElapsedMinutes)} (active)`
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
                    Page {monthly.pagination.page} of{" "}
                    {monthly.pagination.totalPages} ({monthly.pagination.total}{" "}
                    record{monthly.pagination.total === 1 ? "" : "s"})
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
                      disabled={page >= monthly.pagination.totalPages}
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
    </div>
  );
}
