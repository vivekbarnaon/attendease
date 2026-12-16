"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CalendarCheck,
  CalendarClock,
  Clock3,
  Loader2,
  PlaneTakeoff,
  RotateCcw,
  UserCheck,
  Users,
  UserX,
} from "lucide-react";
import { AdminStatCard } from "@/components/admin/AdminStatCard";
import { AttendanceTrendChart } from "@/components/hr/AttendanceTrendChart";
import { HrShell } from "@/components/hr/HrShell";
import {
  AttendanceStatusBadge,
  LeaveTypeBadge,
} from "@/components/hr/hr-badges";
import { extractApiErrorMessage } from "@/lib/axios";
import {
  formatDurationMinutes,
  formatShortDate,
  formatTime,
} from "@/lib/format";
import { getHrDashboard } from "@/services/hr.service";
import type { HrDashboardData } from "@/types/hr.types";

export default function HrOverviewPage() {
  return (
    <HrShell>
      <HrOverviewContent />
    </HrShell>
  );
}

function HrOverviewContent() {
  const [dashboard, setDashboard] = useState<HrDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const data = await getHrDashboard();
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

    void loadDashboard();

    return () => {
      active = false;
    };
  }, [reloadTick]);

  const handleRetry = () => {
    setIsLoading(true);
    setError(null);
    setReloadTick((prev) => prev + 1);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface py-20 shadow-xs">
        <Loader2
          className="h-7 w-7 animate-spin text-primary"
          aria-hidden="true"
        />
        <p className="mt-3 text-sm text-muted">Loading HR workspace...</p>
      </div>
    );
  }

  if (error || !dashboard) {
    return (
      <div className="rounded-2xl border border-red-200 bg-surface p-8 text-center shadow-xs">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="mt-3 text-base font-semibold text-foreground">
          Unable to load HR dashboard
        </h2>
        <p className="mt-1 text-sm text-muted">
          {error ?? "Unexpected empty response."}
        </p>
        <button
          type="button"
          onClick={handleRetry}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Retry
        </button>
      </div>
    );
  }

  const { stats } = dashboard;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <AdminStatCard
          label="Total Employees"
          value={stats.totalEmployees}
          helperText="Active & invited staff"
          icon={Users}
          tone="blue"
        />
        <AdminStatCard
          label="Present Today"
          value={stats.presentToday}
          helperText="Checked in today"
          icon={UserCheck}
          tone="emerald"
        />
        <AdminStatCard
          label="Absent Today"
          value={stats.absentToday}
          helperText="Active staff not checked in"
          icon={UserX}
          tone="slate"
        />
        <AdminStatCard
          label="Pending Leaves"
          value={stats.pendingLeaveRequests}
          helperText="Awaiting HR review"
          icon={CalendarClock}
          tone="amber"
        />
        <AdminStatCard
          label="On Leave Today"
          value={stats.employeesOnLeave}
          helperText="Approved leave active today"
          icon={PlaneTakeoff}
          tone="blue"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <h2 className="text-base font-bold text-foreground">
                Attendance Trend (7 Days)
              </h2>
              <p className="text-xs text-muted">
                Daily employee check-ins and approved leaves
              </p>
            </div>
            <Link
              href="/hr/attendance"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-primary-hover"
            >
              View Attendance
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-4">
            <AttendanceTrendChart data={dashboard.attendanceTrend} />
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <div>
              <h2 className="text-base font-bold text-foreground">
                Department-Wise Summary
              </h2>
              <p className="text-xs text-muted">
                Employees present today by department
              </p>
            </div>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-50 text-accent-orange">
              <Building2 className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>

          {dashboard.departmentSummary.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">
              No employee departments found yet.
            </p>
          ) : (
            <ul className="mt-4 space-y-4">
              {dashboard.departmentSummary.map((dept) => {
                const pct =
                  dept.employeeCount > 0
                    ? Math.round((dept.presentToday / dept.employeeCount) * 100)
                    : 0;

                return (
                  <li key={dept.id}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-foreground">
                        {dept.name}
                      </span>
                      <span className="text-xs text-muted">
                        <strong className="text-foreground">
                          {dept.presentToday}
                        </strong>{" "}
                        / {dept.employeeCount} present
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div className="flex items-center gap-2">
              <CalendarCheck
                className="h-4 w-4 text-primary"
                aria-hidden="true"
              />
              <div>
                <h2 className="text-base font-bold text-foreground">
                  Recent Employee Check-Ins Today
                </h2>
                <p className="text-xs text-muted">
                  Live attendance activity for today
                </p>
              </div>
            </div>
            <Link
              href="/hr/my-attendance"
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-hover"
            >
              <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
              My Attendance
            </Link>
          </div>

          {dashboard.recentCheckIns.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">
              No employee check-ins recorded yet for today.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[500px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs font-semibold uppercase tracking-wider text-muted">
                    <th className="pb-2.5">Employee</th>
                    <th className="pb-2.5">Check-In</th>
                    <th className="pb-2.5">Check-Out</th>
                    <th className="pb-2.5">Hours</th>
                    <th className="pb-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {dashboard.recentCheckIns.map((row) => (
                    <tr key={row.id}>
                      <td className="py-3 pr-3">
                        <p className="font-semibold text-foreground">
                          {row.user?.name ?? "Employee"}
                        </p>
                        <p className="text-xs text-muted">
                          {row.user?.department?.name ?? "Unassigned"}
                        </p>
                      </td>
                      <td className="py-3 pr-3 text-xs text-muted">
                        {formatTime(row.checkIn)}
                      </td>
                      <td className="py-3 pr-3 text-xs text-muted">
                        {formatTime(row.checkOut)}
                      </td>
                      <td className="py-3 pr-3 text-xs font-medium text-foreground">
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
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <h2 className="text-base font-bold text-foreground">
                Pending Leave Applications
              </h2>
              <p className="text-xs text-muted">
                Requests awaiting HR review
              </p>
            </div>
            <Link
              href="/hr/leaves"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-primary-hover"
            >
              Review Leaves
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {dashboard.pendingLeaves.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">
              No pending leave requests right now.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-border">
              {dashboard.pendingLeaves.map((item) => (
                <li key={item.id} className="py-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-foreground">
                      {item.user?.name ?? "Employee"}
                    </p>
                    <LeaveTypeBadge leaveType={item.leaveType} />
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    {formatShortDate(item.startDate)} –{" "}
                    {formatShortDate(item.endDate)} ({item.totalDays}{" "}
                    {item.totalDays === 1 ? "day" : "days"})
                  </p>
                  <p className="mt-1 line-clamp-1 text-xs text-muted">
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
