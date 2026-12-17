"use client";

import { BarChart3 } from "lucide-react";
import type { AttendanceReportDailyPoint } from "@/types/reports.types";

function formatAxisDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

export function AttendanceReportTrendChart({
  title,
  subtitle,
  data,
  mode = "attendance",
}: {
  title: string;
  subtitle?: string;
  data: AttendanceReportDailyPoint[];
  mode?: "attendance" | "late";
}) {
  const sliced = data.slice(-21);

  if (sliced.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-6 shadow-xs">
        <h3 className="text-base font-semibold text-foreground">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <BarChart3 className="h-7 w-7 text-slate-400" aria-hidden="true" />
          <p className="mt-2.5 text-sm text-muted">
            No attendance logs recorded in the selected date window.
          </p>
        </div>
      </div>
    );
  }

  const maxTotal = Math.max(
    1,
    ...sliced.map((point) =>
      mode === "late"
        ? point.lateCount
        : point.presentCount +
          point.lateCount +
          point.halfDayCount +
          point.onLeaveCount
    )
  );

  return (
    <div className="rounded-2xl border border-border bg-surface p-6 shadow-xs">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-foreground">{title}</h3>
          {subtitle && (
            <p className="mt-0.5 text-xs text-muted">{subtitle}</p>
          )}
        </div>

        {mode === "attendance" ? (
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" />
              Present
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-orange-500" />
              Late
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-amber-400" />
              Half Day
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-sky-400" />
              Leave
            </span>
          </div>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-orange-700">
            <span className="h-2.5 w-2.5 rounded-xs bg-orange-500" />
            Late Arrivals
          </span>
        )}
      </div>

      <div className="overflow-x-auto pb-2">
        <div className="flex min-w-max items-end gap-2.5 pt-2">
          {sliced.map((point) => {
            if (mode === "late") {
              const latePx =
                point.lateCount > 0
                  ? Math.max(10, Math.round((point.lateCount / maxTotal) * 120))
                  : 4;
              return (
                <div
                  key={point.date}
                  className="flex min-w-[44px] flex-1 flex-col items-center gap-1.5"
                >
                  <div className="flex h-32 w-9 items-end justify-center rounded-lg bg-stone-100 p-1">
                    <div
                      title={`${point.date}: ${point.lateCount} late arrival(s)`}
                      className={`w-full rounded-xs transition-all duration-300 ${
                        point.lateCount > 0 ? "bg-orange-500" : "bg-stone-200"
                      }`}
                      style={{ height: `${latePx}px` }}
                    />
                  </div>
                  <div className="text-center">
                    <p className="text-[11px] font-semibold text-foreground">
                      {point.lateCount}
                    </p>
                    <p className="text-[10px] text-muted">
                      {formatAxisDate(point.date)}
                    </p>
                  </div>
                </div>
              );
            }

            const total =
              point.presentCount +
              point.lateCount +
              point.halfDayCount +
              point.onLeaveCount;

            const scale = (count: number) =>
              count > 0 ? Math.max(6, Math.round((count / maxTotal) * 120)) : 0;

            return (
              <div
                key={point.date}
                className="flex min-w-[44px] flex-1 flex-col items-center gap-1.5"
              >
                <div
                  title={`${point.date} · Present: ${point.presentCount}, Late: ${point.lateCount}, Half Day: ${point.halfDayCount}, Leave: ${point.onLeaveCount}`}
                  className="flex h-32 w-9 flex-col justify-end gap-0.5 rounded-lg bg-stone-100 p-1"
                >
                  {point.onLeaveCount > 0 && (
                    <div
                      className="w-full rounded-xs bg-sky-400"
                      style={{ height: `${scale(point.onLeaveCount)}px` }}
                    />
                  )}
                  {point.halfDayCount > 0 && (
                    <div
                      className="w-full rounded-xs bg-amber-400"
                      style={{ height: `${scale(point.halfDayCount)}px` }}
                    />
                  )}
                  {point.lateCount > 0 && (
                    <div
                      className="w-full rounded-xs bg-orange-500"
                      style={{ height: `${scale(point.lateCount)}px` }}
                    />
                  )}
                  {point.presentCount > 0 && (
                    <div
                      className="w-full rounded-xs bg-emerald-500"
                      style={{ height: `${scale(point.presentCount)}px` }}
                    />
                  )}
                </div>
                <div className="text-center">
                  <p className="text-[11px] font-semibold text-foreground">
                    {total}
                  </p>
                  <p className="text-[10px] text-muted">
                    {formatAxisDate(point.date)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
