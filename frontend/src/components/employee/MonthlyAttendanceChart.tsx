import { formatDurationMinutes } from "@/lib/format";
import type { EmployeeMonthlyTrendPoint } from "@/types/employee.types";

function formatShortDay(isoDate: string): string {
  const [, , day] = isoDate.split("-");
  return day ?? isoDate;
}

export function MonthlyAttendanceChart({
  data,
}: {
  data: EmployeeMonthlyTrendPoint[];
}) {
  if (data.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-muted">
        No attendance logs recorded for this month yet. Check in to start
        tracking your monthly trend.
      </p>
    );
  }

  const maxMinutes = Math.max(
    480,
    ...data.map((point) => point.workingMinutes)
  );

  return (
    <div>
      <div className="mb-3 flex items-center justify-between text-xs text-muted">
        <span>Daily worked hours this month</span>
        <span>Target: 8h 00m</span>
      </div>

      <div className="flex items-end gap-2 overflow-x-auto pb-2">
        {data.map((point) => {
          const heightPx = Math.max(
            10,
            Math.round((point.workingMinutes / maxMinutes) * 120)
          );
          const barColor =
            point.status === "LATE"
              ? "bg-orange-400"
              : point.status === "HALF_DAY"
                ? "bg-amber-400"
                : point.status === "PENDING"
                  ? "bg-slate-400"
                  : "bg-primary";

          return (
            <div
              key={point.date}
              className="flex min-w-[38px] flex-col items-center gap-1.5"
            >
              <div className="flex h-32 w-8 items-end justify-center rounded-lg bg-slate-100 p-1">
                <div
                  title={`${point.date}: ${formatDurationMinutes(point.workingMinutes)} (${point.status})`}
                  className={`w-full rounded-xs ${barColor} transition-all duration-300`}
                  style={{ height: `${heightPx}px` }}
                />
              </div>
              <span className="text-[10px] font-medium text-muted">
                {formatShortDay(point.date)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
