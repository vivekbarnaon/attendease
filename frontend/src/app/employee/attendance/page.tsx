"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  CalendarCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  LogIn,
  LogOut,
  RotateCcw,
  X,
} from "lucide-react";
import { AttendanceDetailModal } from "@/components/attendance/AttendanceDetailModal";
import { LiveDurationTicker } from "@/components/attendance/LiveDurationTicker";
import { EmployeeShell } from "@/components/employee/EmployeeShell";
import { AttendanceStatusBadge } from "@/components/hr/hr-badges";
import { extractApiErrorMessage } from "@/lib/axios";
import { formatShortDate, formatTime } from "@/lib/format";
import { getEmployeeAttendance } from "@/services/employee.service";
import { checkInToday, checkOutToday } from "@/services/hr.service";
import type { AttendanceStatus, MyAttendanceData } from "@/types/hr.types";

export default function EmployeeAttendancePage() {
  return (
    <EmployeeShell>
      <EmployeeAttendanceContent />
    </EmployeeShell>
  );
}

function EmployeeAttendanceContent() {
  const [dateFilter, setDateFilter] = useState("");
  const [monthFilter, setMonthFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | AttendanceStatus>("");
  const [page, setPage] = useState(1);

  const [data, setData] = useState<MyAttendanceData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [isMutating, setIsMutating] = useState(false);
  const [selectedDetailId, setSelectedDetailId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const res = await getEmployeeAttendance({
          date: dateFilter || undefined,
          month: !dateFilter && monthFilter ? monthFilter : undefined,
          status: statusFilter || undefined,
          page,
          limit: 10,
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
  }, [dateFilter, monthFilter, statusFilter, page, reloadTick]);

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

  const handleResetFilters = () => {
    setIsLoading(true);
    setDateFilter("");
    setMonthFilter("");
    setStatusFilter("");
    setPage(1);
  };

  const todayRec = data?.today ?? null;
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
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-lg font-bold text-foreground">
                Today&apos;s Check-In / Check-Out
              </h2>
              {todayRec ? (
                <AttendanceStatusBadge status={todayRec.status} />
              ) : (
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-muted">
                  Not Checked In
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-muted">
              Check-In: <strong>{formatTime(todayRec?.checkIn)}</strong> ·
              Check-Out: <strong>{formatTime(todayRec?.checkOut)}</strong> ·
              Working Hours:{" "}
              <strong>
                <LiveDurationTicker
                  checkIn={todayRec?.checkIn ?? null}
                  checkOut={todayRec?.checkOut ?? null}
                  workingMinutes={todayRec?.workingMinutes ?? 0}
                />
              </strong>
            </p>
            {data?.policy && (
              <p className="mt-1 text-xs text-muted">
                Policy timezone: {data.policy.timezone}
                {data.policy.workStartTime
                  ? ` · Shift starts ${data.policy.workStartTime} (${data.policy.gracePeriodMinutes}m grace)`
                  : ""}
                {data.policy.breakMinutes > 0
                  ? ` · ${data.policy.breakMinutes}m break deducted`
                  : ""}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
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
          </div>
        </div>
      </section>

      <section id="history" className="scroll-mt-20 space-y-4">
        <div className="grid gap-3 rounded-2xl border border-border bg-surface p-4 shadow-xs sm:grid-cols-12">
          <div className="sm:col-span-4">
            <label
              htmlFor="emp-date-filter"
              className="mb-1 block text-xs font-medium text-muted"
            >
              Specific Date
            </label>
            <input
              id="emp-date-filter"
              type="date"
              value={dateFilter}
              onChange={(e) => {
                setIsLoading(true);
                setDateFilter(e.target.value);
                if (e.target.value) setMonthFilter("");
                setPage(1);
              }}
              className="block w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="sm:col-span-4">
            <label
              htmlFor="emp-month-filter"
              className="mb-1 block text-xs font-medium text-muted"
            >
              Filter by Month
            </label>
            <input
              id="emp-month-filter"
              type="month"
              value={monthFilter}
              onChange={(e) => {
                setIsLoading(true);
                setMonthFilter(e.target.value);
                if (e.target.value) setDateFilter("");
                setPage(1);
              }}
              className="block w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="sm:col-span-4">
            <label
              htmlFor="emp-status-filter"
              className="mb-1 block text-xs font-medium text-muted"
            >
              Status
            </label>
            <select
              id="emp-status-filter"
              value={statusFilter}
              onChange={(e) => {
                setIsLoading(true);
                setStatusFilter(e.target.value as "" | AttendanceStatus);
                setPage(1);
              }}
              className="block w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">All Statuses</option>
              <option value="PRESENT">Present</option>
              <option value="LATE">Late</option>
              <option value="HALF_DAY">Half Day</option>
              <option value="ABSENT">Absent</option>
              <option value="ON_LEAVE">On Leave</option>
              <option value="PENDING">Pending</option>
            </select>
          </div>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface py-16 shadow-xs">
            <Loader2
              className="h-6 w-6 animate-spin text-primary"
              aria-hidden="true"
            />
            <p className="mt-3 text-sm text-muted">
              Loading attendance history...
            </p>
          </div>
        ) : error || !data ? (
          <div className="rounded-2xl border border-red-200 bg-surface p-8 text-center shadow-xs">
            <AlertCircle
              className="mx-auto h-7 w-7 text-red-600"
              aria-hidden="true"
            />
            <p className="mt-2 text-sm font-semibold text-foreground">
              {error ?? "Unable to load attendance history."}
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
        ) : data.records.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface p-10 text-center shadow-xs">
            <CalendarCheck
              className="mx-auto h-8 w-8 text-slate-400"
              aria-hidden="true"
            />
            <h3 className="mt-3 text-base font-semibold text-foreground">
              No attendance records found
            </h3>
            <p className="mt-1 text-sm text-muted">
              Try clearing your filters or check in to create today&apos;s record.
            </p>
            {(dateFilter || monthFilter || statusFilter) && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-4 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-semibold text-foreground hover:bg-slate-50"
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-background text-xs font-semibold uppercase tracking-wider text-muted">
                    <th className="px-5 py-3.5">Date</th>
                    <th className="px-5 py-3.5">Check-In</th>
                    <th className="px-5 py-3.5">Check-Out</th>
                    <th className="px-5 py-3.5">Working Hours</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.records.map((row) => (
                    <tr key={row.id}>
                      <td className="px-5 py-3.5 font-medium text-foreground">
                        {formatShortDate(row.date)}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-muted">
                        {formatTime(row.checkIn)}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-muted">
                        {formatTime(row.checkOut)}
                      </td>
                      <td className="px-5 py-3.5 text-xs font-semibold text-foreground">
                        <LiveDurationTicker
                          checkIn={row.checkIn}
                          checkOut={row.checkOut}
                          workingMinutes={row.workingMinutes}
                        />
                      </td>
                      <td className="px-5 py-3.5">
                        <AttendanceStatusBadge status={row.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedDetailId(row.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-medium text-foreground hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between border-t border-border bg-background px-5 py-3.5 text-xs text-muted">
              <span>
                Page {data.pagination.page} of {data.pagination.totalPages} (
                {data.pagination.total} total)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={data.pagination.page <= 1}
                  onClick={() => {
                    setIsLoading(true);
                    setPage(data.pagination.page - 1);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-3 py-1.5 font-medium text-foreground disabled:opacity-50"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={data.pagination.page >= data.pagination.totalPages}
                  onClick={() => {
                    setIsLoading(true);
                    setPage(data.pagination.page + 1);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-3 py-1.5 font-medium text-foreground disabled:opacity-50"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {selectedDetailId && (
        <AttendanceDetailModal
          attendanceId={selectedDetailId}
          onClose={() => setSelectedDetailId(null)}
        />
      )}
    </div>
  );
}
