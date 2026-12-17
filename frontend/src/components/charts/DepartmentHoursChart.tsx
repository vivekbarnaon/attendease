"use client";

import { Building2 } from "lucide-react";
import { formatDurationMinutes } from "@/lib/format";
import type { DepartmentWorkingHoursSummary } from "@/types/reports.types";

export function DepartmentHoursChart({
  title = "Department-Wise Working Hours",
  subtitle = "Completed working hours and per-member averages",
  departments,
}: {
  title?: string;
  subtitle?: string;
  departments: DepartmentWorkingHoursSummary[];
}) {
  const maxMinutes = Math.max(
    1,
    ...departments.map((d) => d.totalWorkingMinutes)
  );

  return (
    <div className="rounded-2xl border border-border bg-surface p-6 shadow-xs">
      <div className="mb-4 flex items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-foreground">{title}</h3>
          <p className="mt-0.5 text-xs text-muted">{subtitle}</p>
        </div>
        <Building2 className="h-5 w-5 text-muted" aria-hidden="true" />
      </div>

      {departments.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted">
          No department working-hour data available for the selected filters.
        </p>
      ) : (
        <div className="space-y-4">
          {departments.map((dept) => {
            const widthPercent =
              dept.totalWorkingMinutes > 0
                ? Math.max(
                    6,
                    Math.round((dept.totalWorkingMinutes / maxMinutes) * 100)
                  )
                : 0;

            return (
              <div key={dept.departmentId ?? dept.departmentName} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="font-semibold text-foreground">
                    {dept.departmentName}
                    <span className="ml-2 font-normal text-muted">
                      ({dept.employeeCount}{" "}
                      {dept.employeeCount === 1 ? "member" : "members"} ·{" "}
                      {dept.completedDays} completed logs)
                    </span>
                  </div>
                  <div className="font-semibold text-foreground">
                    {formatDurationMinutes(dept.totalWorkingMinutes)}
                    <span className="ml-1.5 font-normal text-muted">
                      (Avg {formatDurationMinutes(dept.averageMinutesPerEmployee)})
                    </span>
                  </div>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-stone-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-600 transition-all duration-300"
                    style={{ width: `${widthPercent}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
