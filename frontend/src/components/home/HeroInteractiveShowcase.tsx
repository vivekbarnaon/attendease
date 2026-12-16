"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/cn";

type ShowcaseRole = "EMPLOYEE" | "HR" | "ADMIN";

interface SimpleRolePreview {
  id: ShowcaseRole;
  label: string;
  eyebrow: string;
  primaryStat: string;
  primaryCaption: string;
  secondaryLeftLabel: string;
  secondaryLeftValue: string;
  secondaryRightLabel: string;
  secondaryRightValue: string;
}

const ROLE_PREVIEWS: readonly SimpleRolePreview[] = [
  {
    id: "EMPLOYEE",
    label: "Employee",
    eyebrow: "Daily Attendance",
    primaryStat: "09:05 AM",
    primaryCaption: "Checked in on time · Asia/Kolkata",
    secondaryLeftLabel: "Shift Duration",
    secondaryLeftValue: "8h 15m",
    secondaryRightLabel: "Leave Balance",
    secondaryRightValue: "36 Days",
  },
  {
    id: "HR",
    label: "HR",
    eyebrow: "Workforce Overview",
    primaryStat: "95.4%",
    primaryCaption: "Team present today across departments",
    secondaryLeftLabel: "Pending Leaves",
    secondaryLeftValue: "3 Requests",
    secondaryRightLabel: "Late Arrivals",
    secondaryRightValue: "2 Staff",
  },
  {
    id: "ADMIN",
    label: "Admin",
    eyebrow: "System Governance",
    primaryStat: "128 Users",
    primaryCaption: "Role-verified accounts & policy control",
    secondaryLeftLabel: "Departments",
    secondaryLeftValue: "6 Active",
    secondaryRightLabel: "Audit Trail",
    secondaryRightValue: "Enabled",
  },
];

export function HeroInteractiveShowcase() {
  const [selectedRole, setSelectedRole] = useState<ShowcaseRole>("EMPLOYEE");
  const current =
    ROLE_PREVIEWS.find((item) => item.id === selectedRole) ?? ROLE_PREVIEWS[0];

  return (
    <div className="relative overflow-hidden rounded-3xl border border-stone-200/80 bg-editorial-dark p-7 text-white shadow-2xl sm:p-8">
      <div
        className="sunset-dark-glow pointer-events-none absolute inset-0"
        aria-hidden="true"
      />

      <div className="relative flex flex-col justify-between space-y-8">
        {/* Minimal Role Switcher */}
        <div className="flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Live System</span>
          </div>

          <div
            role="tablist"
            aria-label="Preview by role"
            className="inline-flex rounded-full border border-white/10 bg-white/[0.04] p-0.5"
          >
            {ROLE_PREVIEWS.map((role) => {
              const active = role.id === selectedRole;
              return (
                <button
                  key={role.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedRole(role.id)}
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-medium transition-all duration-200",
                    active
                      ? "bg-white text-editorial-dark shadow-xs"
                      : "text-slate-300 hover:text-white"
                  )}
                >
                  {role.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Clean Single Focal Metric */}
        <div className="py-2">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-amber-300">
            {current.eyebrow}
          </p>
          <p className="mt-3 text-4xl font-bold tracking-tight text-white sm:text-5xl">
            {current.primaryStat}
          </p>
          <p className="mt-2.5 text-sm text-slate-300">
            {current.primaryCaption}
          </p>
        </div>

        {/* Clean 2-Column Footer Row */}
        <div className="grid grid-cols-2 gap-4 border-t border-white/10 pt-5">
          <div>
            <p className="text-xs text-slate-400">
              {current.secondaryLeftLabel}
            </p>
            <p className="mt-1 text-lg font-semibold text-white">
              {current.secondaryLeftValue}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">
              {current.secondaryRightLabel}
            </p>
            <p className="mt-1 text-lg font-semibold text-amber-300">
              {current.secondaryRightValue}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
