"use client";

import { AlertTriangle, CheckCircle2, Info, Settings2 } from "lucide-react";
import { formatDurationMinutes } from "@/lib/format";
import type { PolicySummary } from "@/types/reports.types";

const DAY_LABELS: Record<number, string> = {
  1: "Mon",
  2: "Tue",
  3: "Wed",
  4: "Thu",
  5: "Fri",
  6: "Sat",
  7: "Sun",
};

export function PolicySummaryBanner({
  policySummary,
  onConfigure,
}: {
  policySummary: PolicySummary;
  onConfigure?: () => void;
}) {
  const hasUnconfigured =
    !policySummary.isWorkScheduleConfigured ||
    !policySummary.isExpectedHoursConfigured ||
    !policySummary.isWeeklyDaysConfigured;

  const workingDaysText =
    policySummary.weeklyWorkingDays.length > 0
      ? policySummary.weeklyWorkingDays
          .map((day) => DAY_LABELS[day] ?? String(day))
          .join(", ")
      : "Not configured";

  return (
    <section
      className={`rounded-2xl border px-5 py-4 ${
        hasUnconfigured
          ? "border-amber-200/90 bg-amber-50/65"
          : "border-emerald-200/90 bg-emerald-50/55"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          {hasUnconfigured ? (
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-amber-600"
              aria-hidden="true"
            />
          ) : (
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
          )}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-foreground">
              <span className="font-semibold">
                Company Work Policy ({policySummary.timezone})
              </span>
              <span className="text-muted">·</span>
              <span>
                Shift:{" "}
                <strong>
                  {policySummary.workStartTime && policySummary.workEndTime
                    ? `${policySummary.workStartTime} – ${policySummary.workEndTime}`
                    : "Not configured"}
                </strong>
              </span>
              <span className="text-muted">·</span>
              <span>
                Break Deduction:{" "}
                <strong>{policySummary.breakMinutes}m</strong>
              </span>
              <span className="text-muted">·</span>
              <span>
                Expected Daily:{" "}
                <strong>
                  {policySummary.expectedDailyMinutes !== null
                    ? formatDurationMinutes(policySummary.expectedDailyMinutes)
                    : "Not configured"}
                </strong>
              </span>
              <span className="text-muted">·</span>
              <span>
                Workdays: <strong>{workingDaysText}</strong>
              </span>
              <span className="text-muted">·</span>
              <span>
                Overnight:{" "}
                <strong>
                  {policySummary.allowOvernightShifts ? "Enabled" : "Disabled"}
                </strong>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
              {policySummary.policyNotes.map((note) => (
                <span key={note} className="inline-flex items-center gap-1">
                  <Info className="h-3.5 w-3.5 shrink-0 text-primary" />
                  {note}
                </span>
              ))}
            </div>
          </div>
        </div>

        {onConfigure && (
          <button
            type="button"
            onClick={onConfigure}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground shadow-xs hover:bg-stone-50"
          >
            <Settings2 className="h-3.5 w-3.5 text-primary" />
            Configure Policy
          </button>
        )}
      </div>
    </section>
  );
}
