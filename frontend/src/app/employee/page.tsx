"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CalendarCheck,
  CalendarPlus,
  CheckCircle2,
  Clock3,
  Loader2,
  LogIn,
  LogOut,
  PlaneTakeoff,
  RotateCcw,
  Timer,
  UserCheck,
  UserX,
  X,
} from "lucide-react";
import { AdminStatCard } from "@/components/admin/AdminStatCard";
import { EmployeeShell } from "@/components/employee/EmployeeShell";
import { MonthlyAttendanceChart } from "@/components/employee/MonthlyAttendanceChart";
import {
  AttendanceStatusBadge,
  LeaveStatusBadge,
  LeaveTypeBadge,
} from "@/components/hr/hr-badges";
import { extractApiErrorMessage } from "@/lib/axios";
import {
  formatDurationMinutes,
  formatShortDate,
  formatTime,
} from "@/lib/format";
import { getEmployeeDashboard } from "@/services/employee.service";
import { checkInToday, checkOutToday } from "@/services/hr.service";
import type { EmployeeDashboardData } from "@/types/employee.types";

export default function EmployeeOverviewPage() {
  return (
    <EmployeeShell>
      <EmployeeOverviewContent />
    </EmployeeShell>
  );
}

function EmployeeOverviewContent() {
  const [dashboard, setDashboard] = useState<EmployeeDashboardData | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [isMutating, setIsMutating] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const data = await getEmployeeDashboard();
        if (active) {
          setDashboard(data);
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

    void load();

    return () => {
      active = false;
    };
  }, [reloadTick]);

  const handleCheckIn = async () => {
    if (isMutating) return;
    setFeedback(null);
    setIsMutating(true);
    try {
      const res = await checkInToday();
      setFeedback({ type: "success", message: res.message });
      setReloadTick((prev) => prev + 1);
    } catch (err) {
      setFeedback({ type: "error", message: extractApiErrorMessage(err) });
    } finally {
      setIsMutating(false);
    }
  };

  const handleCheckOut = async () => {
    if (isMutating) return;
    setFeedback(null);
    setIsMutating(true);
    try {
      const res = await checkOutToday();
      setFeedback({ type: "success", message: res.message });
      setReloadTick((prev) => prev + 1);
    } catch (err) {
      setFeedback({ type: "error", message: extractApiErrorMessage(err) });
    } finally {
      setIsMutating(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface py-20 shadow-xs">
        <Loader2
          className="h-7 w-7 animate-spin text-primary"
          aria-hidden="true"
        />
        <p className="mt-3 text-sm text-muted">
          Loading your employee workspace...
        </p>
      </div>
    );
  }

  if (error || !dashboard) {
    return (
      <div className="rounded-2xl border border-red-200 bg-surface p-8 text-center shadow-xs">
        <AlertCircle
          className="mx-auto h-7 w-7 text-red-600"
          aria-hidden="true"
        />
        <p className="mt-2 text-sm font-semibold text-foreground">
          {error ?? "Unable to load dashboard."}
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

  const todayRec = dashboard.todayAttendance;
  const hasCheckedIn = Boolean(todayRec?.checkIn);
  const hasCheckedOut = Boolean(todayRec?.checkOut);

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
            className="rounded-md p-0.5 opacity-70 hover:opacity-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                Today · {formatShortDate(dashboard.todayDate)}
              </p>
              {todayRec ? (
                <AttendanceStatusBadge status={todayRec.status} />
              ) : (
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-muted">
                  Not Checked In
                </span>
              )}
            </div>

            <h2 className="mt-2 text-lg font-bold text-foreground">
              {hasCheckedOut
                ? "Shift completed for today"
                : hasCheckedIn
                  ? "You are currently checked in"
                  : "Ready to start your workday?"}
            </h2>

            <p className="mt-1 text-sm text-muted">
              Check-In: <strong>{formatTime(todayRec?.checkIn)}</strong> ·
              Check-Out: <strong>{formatTime(todayRec?.checkOut)}</strong> ·
              Worked:{" "}
              <strong>{formatDurationMinutes(todayRec?.workingMinutes)}</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={hasCheckedIn || isMutating}
              onClick={() => void handleCheckIn()}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isMutating && !hasCheckedIn ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <LogIn className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{hasCheckedIn ? "Checked In" : "Check In"}</span>
            </button>

            <button
              type="button"
              disabled={!hasCheckedIn || hasCheckedOut || isMutating}
              onClick={() => void handleCheckOut()}
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isMutating && hasCheckedIn && !hasCheckedOut ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <LogOut className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{hasCheckedOut ? "Checked Out" : "Check Out"}</span>
            </button>

            <Link
              href="/employee/leave"
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-slate-100"
            >
              <CalendarPlus className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Apply for Leave</span>
            </Link>
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <article className="rounded-xl border border-border bg-surface p-5 shadow-xs">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-muted">
                Today&apos;s Status
              </p>
              <div className="mt-2.5">
                {dashboard.stats.todayStatus ? (
                  <AttendanceStatusBadge status={dashboard.stats.todayStatus} />
                ) : (
                  <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-muted">
                    Pending Check-In
                  </span>
                )}
              </div>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 text-accent-orange">
              <Clock3 className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-xs text-muted">Live server attendance state</p>
        </article>

        <article className="rounded-xl border border-border bg-surface p-5 shadow-xs">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-muted">
                Hours This Month
              </p>
              <p className="mt-2 text-2xl font-bold tracking-tight text-foreground">
                {formatDurationMinutes(
                  dashboard.stats.totalWorkingMinutesThisMonth
                )}
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 text-accent-orange">
              <Timer className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-xs text-muted">Completed shift durations</p>
        </article>

        <AdminStatCard
          label="Present Days"
          value={dashboard.stats.presentDays}
          helperText="This calendar month"
          icon={UserCheck}
          tone="emerald"
        />
        <AdminStatCard
          label="Absent Days"
          value={dashboard.stats.absentDays}
          helperText="Elapsed weekdays without log/leave"
          icon={UserX}
          tone="slate"
        />
        <AdminStatCard
          label="Leave Balance"
          value={dashboard.stats.remainingLeaveBalance}
          helperText="Total remaining days this year"
          icon={PlaneTakeoff}
          tone="amber"
        />
      </div>

      <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <h2 className="text-base font-bold text-foreground">
              Monthly Attendance Trend
            </h2>
            <p className="text-xs text-muted">
              Server-calculated hours per workday
            </p>
          </div>
          <Link
            href="/employee/working-hours"
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-primary-hover"
          >
            Working Hours Summary
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
        <div className="mt-4">
          <MonthlyAttendanceChart data={dashboard.monthlyTrend} />
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs lg:col-span-7">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <div className="flex items-center gap-2">
              <CalendarCheck
                className="h-4 w-4 text-primary"
                aria-hidden="true"
              />
              <h2 className="text-base font-bold text-foreground">
                Recent Attendance Activity
              </h2>
            </div>
            <Link
              href="/employee/attendance"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-primary-hover"
            >
              View All
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {dashboard.recentAttendance.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">
              No attendance records yet. Click Check In above to log today.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[460px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs font-semibold uppercase tracking-wider text-muted">
                    <th className="pb-2.5">Date</th>
                    <th className="pb-2.5">Check-In</th>
                    <th className="pb-2.5">Check-Out</th>
                    <th className="pb-2.5">Hours</th>
                    <th className="pb-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {dashboard.recentAttendance.map((row) => (
                    <tr key={row.id}>
                      <td className="py-3 pr-3 font-medium text-foreground">
                        {formatShortDate(row.date)}
                      </td>
                      <td className="py-3 pr-3 text-xs text-muted">
                        {formatTime(row.checkIn)}
                      </td>
                      <td className="py-3 pr-3 text-xs text-muted">
                        {formatTime(row.checkOut)}
                      </td>
                      <td className="py-3 pr-3 text-xs font-semibold text-foreground">
                        {formatDurationMinutes(row.workingMinutes)}
                      </td>
                      <td className="py-3 text-right">
                        <AttendanceStatusBadge status={row.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <h2 className="text-base font-bold text-foreground">
              Recent Leave Applications
            </h2>
            <Link
              href="/employee/leave"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-primary-hover"
            >
              Manage Leave
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {dashboard.recentLeaves.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">
              You have not submitted any leave applications yet.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-border">
              {dashboard.recentLeaves.map((item) => (
                <li key={item.id} className="py-3">
                  <div className="flex items-center justify-between gap-2">
                    <LeaveTypeBadge leaveType={item.leaveType} />
                    <LeaveStatusBadge status={item.status} />
                  </div>
                  <p className="mt-1.5 text-xs font-medium text-foreground">
                    {formatShortDate(item.startDate)} →{" "}
                    {formatShortDate(item.endDate)} ({item.totalDays} day(s))
                  </p>
                  <p className="mt-0.5 line-clamp-1 text-xs text-muted">
                    {item.reason}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
