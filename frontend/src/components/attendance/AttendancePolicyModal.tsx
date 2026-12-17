"use client";

import { useState, type FormEvent } from "react";
import { AlertCircle, Loader2, Settings2, X } from "lucide-react";
import { extractApiErrorMessage } from "@/lib/axios";
import { updateAttendancePolicy } from "@/services/attendance.service";
import type { AttendancePolicy } from "@/types/hr.types";

interface AttendancePolicyModalProps {
  policy: AttendancePolicy;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

const WEEKDAY_OPTIONS = [
  { day: 1, label: "Mon" },
  { day: 2, label: "Tue" },
  { day: 3, label: "Wed" },
  { day: 4, label: "Thu" },
  { day: 5, label: "Fri" },
  { day: 6, label: "Sat" },
  { day: 7, label: "Sun" },
] as const;

export function AttendancePolicyModal({
  policy,
  onClose,
  onSuccess,
}: AttendancePolicyModalProps) {
  const [timezone, setTimezone] = useState(policy.timezone);
  const [workStartTime, setWorkStartTime] = useState(policy.workStartTime ?? "");
  const [workEndTime, setWorkEndTime] = useState(policy.workEndTime ?? "");
  const [gracePeriodMinutes, setGracePeriodMinutes] = useState(
    String(policy.gracePeriodMinutes)
  );
  const [expectedDailyMinutes, setExpectedDailyMinutes] = useState(
    policy.expectedDailyMinutes !== null &&
      policy.expectedDailyMinutes !== undefined
      ? String(policy.expectedDailyMinutes)
      : ""
  );
  const [minFullDayMinutes, setMinFullDayMinutes] = useState(
    policy.minFullDayMinutes !== null ? String(policy.minFullDayMinutes) : ""
  );
  const [minHalfDayMinutes, setMinHalfDayMinutes] = useState(
    String(policy.minHalfDayMinutes)
  );
  const [breakMinutes, setBreakMinutes] = useState(String(policy.breakMinutes));
  const [weeklyWorkingDays, setWeeklyWorkingDays] = useState<number[]>(
    policy.weeklyWorkingDays ?? []
  );
  const [allowOvernightShifts, setAllowOvernightShifts] = useState(
    Boolean(policy.allowOvernightShifts)
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleWorkingDay = (day: number) => {
    setWeeklyWorkingDays((prev) =>
      prev.includes(day)
        ? prev.filter((item) => item !== day)
        : [...prev, day].sort((a, b) => a - b)
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await updateAttendancePolicy({
        timezone: timezone.trim(),
        workStartTime: workStartTime.trim() ? workStartTime.trim() : null,
        workEndTime: workEndTime.trim() ? workEndTime.trim() : null,
        gracePeriodMinutes: Number(gracePeriodMinutes || 0),
        expectedDailyMinutes: expectedDailyMinutes.trim()
          ? Number(expectedDailyMinutes)
          : null,
        minFullDayMinutes: minFullDayMinutes.trim()
          ? Number(minFullDayMinutes)
          : null,
        minHalfDayMinutes: Number(minHalfDayMinutes || 0),
        breakMinutes: Number(breakMinutes || 0),
        weeklyWorkingDays,
        allowOvernightShifts,
      });
      onSuccess(response.message);
      onClose();
    } catch (err) {
      setError(extractApiErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Configure attendance policy"
    >
      <div className="w-full max-w-lg rounded-2xl border border-border bg-surface shadow-xl">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-50 text-accent-orange">
              <Settings2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Company Attendance Policy
              </h2>
              <p className="text-xs text-muted">
                Configure timezone, work timings, thresholds, and breaks
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close policy modal"
            className="rounded-lg p-1.5 text-muted hover:bg-slate-100 hover:text-foreground"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="policy-tz"
              className="mb-1.5 block text-xs font-semibold text-foreground"
            >
              Company Timezone (IANA)
            </label>
            <input
              id="policy-tz"
              type="text"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              placeholder="Asia/Kolkata"
              className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="policy-start"
                className="mb-1.5 block text-xs font-semibold text-foreground"
              >
                Work Start Time (Optional)
              </label>
              <input
                id="policy-start"
                type="time"
                value={workStartTime}
                onChange={(e) => setWorkStartTime(e.target.value)}
                className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label
                htmlFor="policy-end"
                className="mb-1.5 block text-xs font-semibold text-foreground"
              >
                Work End Time (Optional)
              </label>
              <input
                id="policy-end"
                type="time"
                value={workEndTime}
                onChange={(e) => setWorkEndTime(e.target.value)}
                className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label
                htmlFor="policy-grace"
                className="mb-1.5 block text-xs font-semibold text-foreground"
              >
                Grace Period (Minutes)
              </label>
              <input
                id="policy-grace"
                type="number"
                min={0}
                max={180}
                value={gracePeriodMinutes}
                onChange={(e) => setGracePeriodMinutes(e.target.value)}
                className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label
                htmlFor="policy-break"
                className="mb-1.5 block text-xs font-semibold text-foreground"
              >
                Break Deduction (Minutes)
              </label>
              <input
                id="policy-break"
                type="number"
                min={0}
                max={240}
                value={breakMinutes}
                onChange={(e) => setBreakMinutes(e.target.value)}
                className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label
                htmlFor="policy-full"
                className="mb-1.5 block text-xs font-semibold text-foreground"
              >
                Min Full-Day Minutes (Optional)
              </label>
              <input
                id="policy-full"
                type="number"
                min={60}
                max={960}
                placeholder="e.g. 480"
                value={minFullDayMinutes}
                onChange={(e) => setMinFullDayMinutes(e.target.value)}
                className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label
                htmlFor="policy-half"
                className="mb-1.5 block text-xs font-semibold text-foreground"
              >
                Min Half-Day Minutes
              </label>
              <input
                id="policy-half"
                type="number"
                min={0}
                max={720}
                value={minHalfDayMinutes}
                onChange={(e) => setMinHalfDayMinutes(e.target.value)}
                className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label
                htmlFor="policy-expected"
                className="mb-1.5 block text-xs font-semibold text-foreground"
              >
                Expected Daily Minutes (Optional)
              </label>
              <input
                id="policy-expected"
                type="number"
                min={60}
                max={960}
                placeholder="e.g. 480"
                value={expectedDailyMinutes}
                onChange={(e) => setExpectedDailyMinutes(e.target.value)}
                className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-foreground">
              Weekly Working Days (Leave unselected if policy not configured)
            </p>
            <div className="flex flex-wrap gap-2">
              {WEEKDAY_OPTIONS.map((item) => {
                const selected = weeklyWorkingDays.includes(item.day);
                return (
                  <button
                    key={item.day}
                    type="button"
                    onClick={() => toggleWorkingDay(item.day)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      selected
                        ? "border-primary bg-primary text-white"
                        : "border-border bg-background text-muted hover:text-foreground"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex items-center gap-2.5 rounded-lg border border-border bg-background px-3 py-2.5 text-xs font-medium text-foreground">
            <input
              type="checkbox"
              checked={allowOvernightShifts}
              onChange={(e) => setAllowOvernightShifts(e.target.checked)}
              className="h-4 w-4 rounded border-border accent-primary"
            />
            Allow overnight shifts spanning across calendar days
          </label>

          <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-border bg-surface px-4 py-2 text-sm font-semibold text-foreground hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  Updating...
                </>
              ) : (
                "Update Policy"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
