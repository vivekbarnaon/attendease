"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Clock, Loader2, X } from "lucide-react";
import { AttendanceStatusBadge } from "@/components/hr/hr-badges";
import { extractApiErrorMessage } from "@/lib/axios";
import {
  formatDurationMinutes,
  formatShortDate,
  formatTime,
} from "@/lib/format";
import { getEmployeeWorkingHoursDetail } from "@/services/working-hours.service";
import type { EmployeeWorkingHoursDetailData } from "@/types/reports.types";

export function EmployeeWorkingHoursModal({
  employeeId,
  startDate,
  endDate,
  onClose,
}: {
  employeeId: string;
  startDate?: string;
  endDate?: string;
  onClose: () => void;
}) {
  const [data, setData] = useState<EmployeeWorkingHoursDetailData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      setIsLoading(true);
      try {
        const res = await getEmployeeWorkingHoursDetail(employeeId, {
          startDate,
          endDate,
          page: 1,
          limit: 30,
        });
        if (active) {
          setData(res);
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
  }, [employeeId, startDate, endDate]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Employee working-hour details"
    >
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-border bg-surface shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-surface px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-50 text-accent-orange">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-foreground">
                {data?.employee.name ?? "Employee Working Hours"}
              </h2>
              <p className="text-xs text-muted">
                {data?.employee
                  ? `${data.employee.department?.name ?? "Unassigned"} · ${data.employee.designation ?? data.employee.role}`
                  : "Attendance-based working duration logs"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-muted hover:bg-stone-100 hover:text-foreground"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <p className="mt-2.5 text-xs text-muted">
                Loading working-hour history...
              </p>
            </div>
          ) : error || !data ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error ?? "Failed to load details."}</span>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-border bg-background p-3.5">
                  <p className="text-[11px] font-medium text-muted">
                    Period Completed
                  </p>
                  <p className="mt-1 text-lg font-bold text-foreground">
                    {formatDurationMinutes(data.summary.totalCompletedMinutes)}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-background p-3.5">
                  <p className="text-[11px] font-medium text-muted">
                    Avg / Completed Day
                  </p>
                  <p className="mt-1 text-lg font-bold text-foreground">
                    {formatDurationMinutes(
                      data.summary.averageMinutesPerCompletedDay
                    )}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-background p-3.5">
                  <p className="text-[11px] font-medium text-muted">
                    This Week
                  </p>
                  <p className="mt-1 text-lg font-bold text-foreground">
                    {formatDurationMinutes(
                      data.weeklySummary.totalCompletedMinutes
                    )}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-background p-3.5">
                  <p className="text-[11px] font-medium text-muted">
                    Incomplete / Active
                  </p>
                  <p className="mt-1 text-lg font-bold text-foreground">
                    {data.summary.incompleteSessions}
                  </p>
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-border">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-border bg-background font-semibold uppercase tracking-wider text-muted">
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3">Check-In</th>
                        <th className="px-4 py-3">Check-Out</th>
                        <th className="px-4 py-3">Session</th>
                        <th className="px-4 py-3">Completed Hours</th>
                        <th className="px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {data.records.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="px-4 py-8 text-center text-muted"
                          >
                            No attendance records in this period.
                          </td>
                        </tr>
                      ) : (
                        data.records.map((rec) => (
                          <tr key={rec.id} className="hover:bg-stone-50/70">
                            <td className="px-4 py-3 font-medium text-foreground">
                              {formatShortDate(rec.date)}
                            </td>
                            <td className="px-4 py-3 text-foreground">
                              {formatTime(rec.checkIn)}
                            </td>
                            <td className="px-4 py-3 text-foreground">
                              {formatTime(rec.checkOut)}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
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
                            <td className="px-4 py-3 font-semibold text-foreground">
                              {rec.isCompleted
                                ? formatDurationMinutes(rec.completedMinutes)
                                : rec.liveElapsedMinutes !== null
                                  ? `${formatDurationMinutes(rec.liveElapsedMinutes)} (live)`
                                  : "Incomplete"}
                            </td>
                            <td className="px-4 py-3">
                              <AttendanceStatusBadge status={rec.status} />
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
