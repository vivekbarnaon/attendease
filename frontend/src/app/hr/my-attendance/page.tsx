"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Loader2,
  LogIn,
  LogOut,
  RotateCcw,
  Timer,
  X,
} from "lucide-react";
import { AdminStatCard } from "@/components/admin/AdminStatCard";
import { HrShell } from "@/components/hr/HrShell";
import { AttendanceStatusBadge } from "@/components/hr/hr-badges";
import { extractApiErrorMessage } from "@/lib/axios";
import {
  formatDurationMinutes,
  formatShortDate,
  formatTime,
} from "@/lib/format";
import {
  checkInToday,
  checkOutToday,
  getMyAttendance,
} from "@/services/hr.service";
import type { MyAttendanceData } from "@/types/hr.types";

export default function HrMyAttendancePage() {
  return (
    <HrShell>
      <HrMyAttendanceContent />
    </HrShell>
  );
}

function HrMyAttendanceContent() {
  const [data, setData] = useState<MyAttendanceData | null>(null);
  const [page, setPage] = useState(1);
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
        const result = await getMyAttendance(page, 10);
        if (active) {
          setData(result);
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
  }, [page, reloadTick]);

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
      <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface py-16 shadow-xs">
        <Loader2
          className="h-6 w-6 animate-spin text-primary"
          aria-hidden="true"
        />
        <p className="mt-3 text-sm text-muted">
          Loading personal attendance...
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-red-200 bg-surface p-8 text-center shadow-xs">
        <AlertCircle
          className="mx-auto h-7 w-7 text-red-600"
          aria-hidden="true"
        />
        <p className="mt-2 text-sm font-semibold text-foreground">
          {error ?? "Unable to load attendance."}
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

  const today = data.today;
  const hasCheckedIn = Boolean(today?.checkIn);
  const hasCheckedOut = Boolean(today?.checkOut);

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
            aria-label="Dismiss message"
            className="rounded-md p-0.5 opacity-70 hover:opacity-100"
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
                Today&apos;s Attendance
              </h2>
              {today ? (
                <AttendanceStatusBadge status={today.status} />
              ) : (
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-muted">
                  Not Checked In
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-muted">
              Check-In: <strong>{formatTime(today?.checkIn)}</strong> ·
              Check-Out: <strong>{formatTime(today?.checkOut)}</strong> ·
              Worked:{" "}
              <strong>{formatDurationMinutes(today?.workingMinutes)}</strong>
            </p>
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

      <div className="grid gap-4 sm:grid-cols-2">
        <AdminStatCard
          label="Total Days Logged"
          value={data.summary.totalDays}
          helperText="Your recorded attendance days"
          icon={Clock3}
          tone="blue"
        />
        <article className="rounded-xl border border-border bg-surface p-5 shadow-xs">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-muted">
                Cumulative Working Hours
              </p>
              <p className="mt-2 text-3xl font-bold tracking-tight text-foreground">
                {formatDurationMinutes(data.summary.totalWorkingMinutes)}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <Timer className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
          <p className="mt-3 text-xs text-muted">
            Calculated automatically on check-out
          </p>
        </article>
      </div>

      <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-xs">
        <div className="border-b border-border px-5 py-4">
          <h3 className="text-base font-bold text-foreground">
            Personal Attendance History
          </h3>
        </div>

        {data.records.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted">
            No attendance history recorded yet. Click Check In above to log
            today.
          </p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-background text-xs font-semibold uppercase tracking-wider text-muted">
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Check-In</th>
                    <th className="px-5 py-3">Check-Out</th>
                    <th className="px-5 py-3">Working Hours</th>
                    <th className="px-5 py-3 text-right">Status</th>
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
                        {formatDurationMinutes(row.workingMinutes)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <AttendanceStatusBadge status={row.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between border-t border-border bg-background px-5 py-3 text-xs text-muted">
              <span>
                Page {data.pagination.page} of {data.pagination.totalPages}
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
          </>
        )}
      </section>
    </div>
  );
}
