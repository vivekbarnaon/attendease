"use client";

import { BarChart3 } from "lucide-react";
import { formatDurationMinutes } from "@/lib/format";

export interface WorkingHoursChartBar {
  label: string;
  subLabel?: string;
  minutes: number;
  isIncomplete?: boolean;
  tooltip: string;
}

export function WorkingHoursBarChart({
  title,
  subtitle,
  bars,
  targetMinutes,
  emptyMessage = "No completed working-hour records found in this date range.",
}: {
  title: string;
  subtitle?: string;
  bars: WorkingHoursChartBar[];
  targetMinutes?: number | null;
  emptyMessage?: string;
}) {
  const hasAnyPositive = bars.some((bar) => bar.minutes > 0 || bar.isIncomplete);

  if (bars.length === 0 || !hasAnyPositive) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-6 shadow-xs">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-foreground">{title}</h3>
            {subtitle && (
              <p className="mt-0.5 text-xs text-muted">{subtitle}</p>
            )}
          </div>
        </div>
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <BarChart3 className="h-7 w-7 text-slate-400" aria-hidden="true" />
          <p className="mt-2.5 max-w-sm text-sm text-muted">{emptyMessage}</p>
        </div>
      </div>
    );
  }

  const maxMinutes = Math.max(
    targetMinutes ?? 0,
    480,
    ...bars.map((bar) => bar.minutes)
  );

  const targetPercent =
    targetMinutes && targetMinutes > 0
      ? Math.min(100, Math.round((targetMinutes / maxMinutes) * 100))
      : null;

  return (
    <div className="rounded-2xl border border-border bg-surface p-6 shadow-xs">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-foreground">{title}</h3>
          {subtitle && (
            <p className="mt-0.5 text-xs text-muted">{subtitle}</p>
          )}
        </div>
        {targetMinutes ? (
          <span className="rounded-full border border-orange-200 bg-orange-50 px-2.5 py-0.5 text-[11px] font-semibold text-accent-orange">
            Target: {formatDurationMinutes(targetMinutes)}
          </span>
        ) : (
          <span className="rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] font-medium text-muted">
            Actuals only
          </span>
        )}
      </div>

      <div className="relative overflow-x-auto pb-2">
        <div className="relative flex min-w-max items-end gap-2.5 pt-4">
          {targetPercent !== null && (
            <div
              className="pointer-events-none absolute right-0 left-0 border-t border-dashed border-orange-400/70"
              style={{ bottom: `${28 + Math.round((targetPercent / 100) * 128)}px` }}
            />
          )}

          {bars.map((bar) => {
            const heightPx =
              bar.minutes > 0
                ? Math.max(10, Math.round((bar.minutes / maxMinutes) * 128))
                : bar.isIncomplete
                  ? 14
                  : 4;

            return (
              <div
                key={`${bar.label}-${bar.subLabel ?? ""}`}
                className="flex min-w-[44px] flex-1 flex-col items-center gap-1.5"
              >
                <div className="flex h-32 w-full max-w-[38px] items-end justify-center rounded-lg bg-stone-100/90 p-1">
                  <div
                    title={bar.tooltip}
                    className={`w-full rounded-sm transition-all duration-300 ${
                      bar.isIncomplete
                        ? "border border-dashed border-amber-500 bg-amber-200/80"
                        : bar.minutes > 0
                          ? "bg-primary hover:bg-primary-hover"
                          : "bg-stone-200"
                    }`}
                    style={{ height: `${heightPx}px` }}
                  />
                </div>
                <div className="text-center leading-tight">
                  <p className="text-[11px] font-semibold text-foreground">
                    {bar.label}
                  </p>
                  {bar.subLabel && (
                    <p className="text-[10px] text-muted">{bar.subLabel}</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
