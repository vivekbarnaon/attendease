"use client";

import { usePathname } from "next/navigation";
import { LogOut, Menu, UserCheck } from "lucide-react";
import { NotificationBell } from "@/components/shared/NotificationBell";
import type { AuthenticatedUser } from "@/types/auth.types";

interface EmployeeHeaderProps {
  user: AuthenticatedUser | null;
  onOpenMobileMenu: () => void;
  onLogout: () => void;
  isLoggingOut: boolean;
}

const EMPLOYEE_ROUTE_TITLES: Record<
  string,
  { title: string; subtitle: string }
> = {
  "/employee": {
    title: "Employee Overview",
    subtitle: "Daily check-in status, working hours, and leave summary.",
  },
  "/employee/attendance": {
    title: "My Attendance",
    subtitle: "Mark daily check-in/out and inspect your attendance history.",
  },
  "/employee/working-hours": {
    title: "Working Hours",
    subtitle: "Daily, weekly, and monthly server-calculated working hours.",
  },
  "/employee/leave": {
    title: "My Leave",
    subtitle: "Apply for leave, check balances, and track approvals.",
  },
  "/employee/profile": {
    title: "My Profile",
    subtitle: "View your organization details and update personal settings.",
  },
  "/employee/notifications": {
    title: "Notifications",
    subtitle: "View leave status updates, attendance alerts, and policy notices.",
  },
};

export function EmployeeHeader({
  user,
  onOpenMobileMenu,
  onLogout,
  isLoggingOut,
}: EmployeeHeaderProps) {
  const pathname = usePathname();
  const pageMeta = EMPLOYEE_ROUTE_TITLES[pathname] ?? {
    title: "Employee Portal",
    subtitle: "Personal attendance and leave management.",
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
                <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <div className="text-left leading-tight">
                <p className="text-xs font-semibold text-foreground">
                  {user.name}
                </p>
                <p className="text-[11px] text-muted">
                  {user.department?.name ?? "Employee"} · {user.role}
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
