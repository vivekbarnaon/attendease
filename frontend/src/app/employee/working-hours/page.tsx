"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CalendarDays,
  CalendarRange,
  Clock,
  Info,
  RefreshCw,
  Timer,
} from "lucide-react";
import { EmployeeShell } from "@/components/employee/EmployeeShell";
import { AttendanceStatusBadge } from "@/components/hr/hr-badges";
import { extractApiErrorMessage } from "@/lib/axios";
import {
  formatDurationMinutes,
  formatShortDate,
  formatTime,
} from "@/lib/format";
import { getEmployeeWorkingHours } from "@/services/employee.service";
import type { EmployeeWorkingHoursData } from "@/types/employee.types";

interface SummaryMetricCardProps {
  label: string;
  value: string;
  helperText: string;
  icon: typeof Clock;
  toneClass: string;
}

function SummaryMetricCard({
  label,
  value,
  helperText,
  icon: Icon,
  toneClass,
}: SummaryMetricCardProps) {
  return (
    <article className="rounded-xl border border-border bg-surface p-5 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-muted">{label}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-foreground">
            {value}
          </p>
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${toneClass}`}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
      </div>
      <p className="mt-3 text-xs text-muted">{helperText}</p>
    </article>
  );
}

export default function EmployeeWorkingHoursPage() {
  const [data, setData] = useState<EmployeeWorkingHoursData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;

    const loadWorkingHours = async () => {
      try {
        const result = await getEmployeeWorkingHours();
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

    void loadWorkingHours();
    return () => {
      active = false;
    };
  }, [reloadTick]);

  const handleRetry = () => {
    setIsLoading(true);
    setError(null);
    setReloadTick((prev) => prev + 1);
  };

  return (
    <EmployeeShell>
      {isLoading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-32 animate-pulse rounded-xl border border-border bg-surface"
              />
            ))}
          </div>
          <div className="h-72 animate-pulse rounded-xl border border-border bg-surface" />
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6">
          <div className="flex items-start gap-3">
            <AlertCircle
              className="mt-0.5 h-5 w-5 shrink-0 text-red-600"
              aria-hidden="true"
            />
            <div>
              <h2 className="text-sm font-semibold text-red-900">
                Unable to load working hours
              </h2>
              <p className="mt-1 text-sm text-red-700">{error}</p>
              <button
                type="button"
                onClick={handleRetry}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry
              </button>
            </div>
          </div>
        </div>
      ) : data ? (
        <div className="space-y-6">
          {/* Summary cards */}
          <section
            aria-label="Working hours summary"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <SummaryMetricCard
              label="Daily Working Hours"
              value={formatDurationMinutes(data.summary.todayMinutes)}
              helperText="Hours completed today"
              icon={Clock}
              toneClass="bg-orange-50 text-accent-orange"
            />
            <SummaryMetricCard
              label="Weekly Working Hours"
              value={formatDurationMinutes(data.summary.weekMinutes)}
              helperText="Monday through today"
              icon={CalendarDays}
              toneClass="bg-emerald-50 text-emerald-600"
            />
            <SummaryMetricCard
              label="Monthly Working Hours"
              value={formatDurationMinutes(data.summary.monthMinutes)}
              helperText="Current calendar month"
              icon={CalendarRange}
              toneClass="bg-amber-50 text-amber-600"
            />
            <SummaryMetricCard
              label="Total Hours Completed"
              value={formatDurationMinutes(data.summary.totalMinutes)}
              helperText={`${data.summary.completedDays} completed day(s) · Avg ${formatDurationMinutes(
                data.summary.averageMinutesPerDay
              )}/day`}
              icon={Timer}
              toneClass="bg-slate-100 text-foreground"
            />
          </section>

          {/* Backend calculation note */}
          <section className="rounded-xl border border-orange-200/80 bg-orange-50/70 px-5 py-4">
            <div className="flex items-start gap-3">
              <Info
                className="mt-0.5 h-5 w-5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Attendance-Based Calculation Note
                </h2>
                <p className="mt-1 text-sm text-muted">{data.policyNote}</p>
              </div>
            </div>
          </section>

          {/* Daily Breakdown Table */}
          <section className="overflow-hidden rounded-xl border border-border bg-surface shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Attendance-Based Daily Breakdown
                </h2>
                <p className="text-xs text-muted">
                  Recent daily logs showing server-calculated check-in to check-out duration
                </p>
              </div>
              <Link
                href="/employee/attendance"
                className="text-xs font-semibold text-primary hover:text-primary-hover"
              >
                Open Full Attendance History →
              </Link>
            </div>

            {data.dailyRecords.length === 0 ? (
              <div className="px-6 py-12 text-center text-sm text-muted">
                No attendance records logged yet. Check in from your dashboard to start tracking hours.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-border text-left text-sm">
                  <thead className="bg-background text-xs font-semibold uppercase tracking-wide text-muted">
                    <tr>
                      <th className="px-6 py-3.5">Date</th>
                      <th className="px-6 py-3.5">Check In</th>
                      <th className="px-6 py-3.5">Check Out</th>
                      <th className="px-6 py-3.5">Duration</th>
                      <th className="px-6 py-3.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {data.dailyRecords.map((record) => (
                      <tr key={record.id} className="hover:bg-slate-50/70">
                        <td className="whitespace-nowrap px-6 py-4 font-medium text-foreground">
                          {formatShortDate(record.date)}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-muted">
                          {formatTime(record.checkIn)}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-muted">
                          {record.checkOut ? (
                            formatTime(record.checkOut)
                          ) : (
                            <span className="text-amber-700">In Progress</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 font-semibold text-foreground">
                          {record.checkOut
                            ? formatDurationMinutes(record.workingMinutes)
                            : "—"}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <AttendanceStatusBadge status={record.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      ) : null}
    </EmployeeShell>
  );
}
