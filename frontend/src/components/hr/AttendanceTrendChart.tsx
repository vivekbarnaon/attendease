import type { AttendanceTrendPoint } from "@/types/hr.types";

function formatDayLabel(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
  }).format(dt);
}

export function AttendanceTrendChart({
  data,
}: {
  data: AttendanceTrendPoint[];
}) {
  const maxTotal = Math.max(
    1,
    ...data.map((point) => point.presentCount + point.leaveCount)
  );

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span>Last 7 days (live database records)</span>
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-primary" />
            Present
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-amber-400" />
            On Leave
          </span>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-2 pt-2">
        {data.map((point) => {
          const presentHeight = Math.round(
            (point.presentCount / maxTotal) * 120
          );
          const leaveHeight = Math.round((point.leaveCount / maxTotal) * 120);

          return (
            <div
              key={point.date}
              className="flex flex-col items-center justify-end gap-2"
            >
              <div className="flex h-32 w-full max-w-[38px] flex-col justify-end gap-0.5 rounded-lg bg-slate-100 p-1">
                {point.leaveCount > 0 && (
                  <div
                    title={`${point.leaveCount} on leave`}
                    className="w-full rounded-xs bg-amber-400 transition-all duration-300"
                    style={{ height: `${Math.max(6, leaveHeight)}px` }}
                  />
                )}
                {point.presentCount > 0 && (
                  <div
                    title={`${point.presentCount} present`}
                    className="w-full rounded-xs bg-primary transition-all duration-300"
                    style={{ height: `${Math.max(6, presentHeight)}px` }}
                  />
                )}
              </div>
              <div className="text-center">
                <p className="text-[11px] font-semibold text-foreground">
                  {point.presentCount}
                </p>
                <p className="text-[10px] text-muted">
                  {formatDayLabel(point.date)}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
