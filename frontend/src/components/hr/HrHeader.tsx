"use client";

import { usePathname } from "next/navigation";
import { LogOut, Menu, Users } from "lucide-react";
import { NotificationBell } from "@/components/shared/NotificationBell";
import type { AuthenticatedUser } from "@/types/auth.types";

interface HrHeaderProps {
  user: AuthenticatedUser | null;
  onOpenMobileMenu: () => void;
  onLogout: () => void;
  isLoggingOut: boolean;
}

const HR_ROUTE_TITLES: Record<string, { title: string; subtitle: string }> = {
  "/hr": {
    title: "HR Overview",
    subtitle: "Daily workforce attendance, pending leaves, and team trends.",
  },
  "/hr/employees": {
    title: "Employee Management",
    subtitle: "Search, filter, and inspect employee profiles.",
  },
  "/hr/attendance": {
    title: "Attendance Management",
    subtitle: "Monitor workforce check-ins, check-outs, and working hours.",
  },
  "/hr/leaves": {
    title: "Leave Management",
    subtitle: "Review and process employee leave applications.",
  },
  "/hr/working-hours": {
    title: "Workforce Working Hours",
    subtitle: "Monitor completed work duration, department totals, and employee averages.",
  },
  "/hr/reports": {
    title: "Workforce Reports",
    subtitle: "Attendance trends, late arrivals, working hours analytics, and CSV export.",
  },
  "/hr/my-attendance": {
    title: "My Attendance",
    subtitle: "Mark your daily check-in/out and track personal working hours.",
  },
  "/hr/my-leave": {
    title: "My Leave",
    subtitle: "Apply for personal leave and view your remaining balances.",
  },
  "/hr/notifications": {
    title: "Notifications",
    subtitle: "Track leave requests, approvals, attendance updates, and policy alerts.",
  },
};

export function HrHeader({
  user,
  onOpenMobileMenu,
  onLogout,
  isLoggingOut,
}: HrHeaderProps) {
  const pathname = usePathname();
  const pageMeta = HR_ROUTE_TITLES[pathname] ?? {
    title: "HR Portal",
    subtitle: "Workforce and personal operations.",
  };

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur-sm">
      <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex items-center justify-center rounded-lg border border-border bg-surface p-2 text-foreground transition-colors hover:bg-slate-50 lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold tracking-tight text-foreground sm:text-xl">
              {pageMeta.title}
            </h1>
            <p className="hidden truncate text-xs text-muted sm:block">
              {pageMeta.subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <NotificationBell />
          {user && (
            <div className="hidden items-center gap-2.5 rounded-lg border border-border bg-background px-3 py-1.5 sm:flex">
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-orange-50 text-accent-orange">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <div className="text-left leading-tight">
                <p className="text-xs font-semibold text-foreground">
                  {user.name}
                </p>
                <p className="text-[11px] text-muted">
                  {user.department?.name ?? "HR"} · {user.role}
                </p>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onLogout}
            disabled={isLoggingOut}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">
              {isLoggingOut ? "Signing out..." : "Logout"}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
