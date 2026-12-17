"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  Bell,
  CalendarDays,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Clock,
  Clock3,
  History,
  LayoutDashboard,
  LogOut,
  Timer,
  UserCheck,
  UserCircle,
  X,
} from "lucide-react";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/cn";

interface EmployeeNavItem {
  label: string;
  href?: string;
  matchPath?: string;
  icon: LucideIcon;
  comingSoon?: boolean;
}

const EMPLOYEE_NAV_ITEMS: readonly EmployeeNavItem[] = [
  { label: "Overview", href: "/employee", matchPath: "/employee", icon: LayoutDashboard },
  {
    label: "My Attendance",
    href: "/employee/attendance",
    matchPath: "/employee/attendance",
    icon: Clock3,
  },
  {
    label: "Attendance History",
    href: "/employee/attendance#history",
    icon: History,
  },
  {
    label: "Working Hours",
    href: "/employee/working-hours",
    matchPath: "/employee/working-hours",
    icon: Timer,
  },
  {
    label: "My Leave",
    href: "/employee/leave",
    matchPath: "/employee/leave",
    icon: CalendarPlus,
  },
  {
    label: "Leave History",
    href: "/employee/leave#history",
    icon: CalendarDays,
  },
  {
    label: "My Profile",
    href: "/employee/profile",
    matchPath: "/employee/profile",
    icon: UserCircle,
  },
  {
    label: "Notifications",
    href: "/employee/notifications",
    matchPath: "/employee/notifications",
    icon: Bell,
  },
];

interface EmployeeSidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  onLogout: () => void;
  isLoggingOut: boolean;
}

export function EmployeeSidebar({
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile,
  onLogout,
  isLoggingOut,
}: EmployeeSidebarProps) {
  const pathname = usePathname();

  const renderBody = (collapsed: boolean, isMobile = false) => (
    <div className="relative flex h-full flex-col overflow-hidden bg-editorial-dark text-white">
      <div
        className="sunset-dark-glow pointer-events-none absolute inset-0 opacity-55"
        aria-hidden="true"
      />
      <div
        className={cn(
          "relative flex h-16 items-center border-b border-white/10",
          collapsed ? "justify-center px-2" : "justify-between px-4"
        )}
      >
        <Link
          href="/employee"
          onClick={onCloseMobile}
          className="flex items-center gap-2.5 overflow-hidden"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 text-editorial-dark shadow-xs">
            <Clock className="h-5 w-5" aria-hidden="true" />
          </span>
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-base font-bold tracking-tight text-white">
                {siteConfig.name}
              </p>
              <p className="flex items-center gap-1 text-[11px] font-medium text-slate-400">
                <UserCheck className="h-3 w-3" aria-hidden="true" />
                Employee Portal
              </p>
            </div>
          )}
        </Link>

        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation sidebar"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-white lg:inline-flex"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      <nav
        aria-label="Employee sidebar navigation"
        className="relative flex-1 space-y-1 overflow-y-auto px-3 py-4"
      >
        {EMPLOYEE_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.matchPath !== undefined && pathname === item.matchPath;

          if (!item.href || item.comingSoon) {
            return (
              <div
                key={item.label}
                aria-disabled="true"
                title={`${item.label} — Coming soon`}
                className={cn(
                  "flex items-center rounded-lg px-3 py-2 text-sm font-medium text-slate-400/80 select-none",
                  collapsed ? "justify-center" : "justify-between gap-2"
                )}
              >
                <span
                  className={cn(
                    "flex items-center gap-3",
                    !collapsed && "min-w-0 flex-1"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!collapsed && (
                  <span className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-300">
                    Soon
                  </span>
                )}
              </div>
            );
          }

          return (
            <Link
              key={item.label}
              href={item.href}
              onClick={onCloseMobile}
              title={collapsed ? item.label : undefined}
              className={cn(
                "flex items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                collapsed ? "justify-center" : "gap-3",
                isActive
                  ? "bg-gradient-to-r from-amber-400 to-orange-500 font-semibold text-editorial-dark shadow-xs"
                  : "text-slate-300 hover:bg-white/10 hover:text-white"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      <div className="relative border-t border-white/10 p-3">
        <button
          type="button"
          onClick={onLogout}
          disabled={isLoggingOut}
          title={collapsed ? "Logout" : undefined}
          className={cn(
            "flex w-full items-center rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-60",
            collapsed ? "justify-center" : "gap-3"
          )}
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!collapsed && (
            <span>{isLoggingOut ? "Signing out..." : "Logout"}</span>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={cn(
          "hidden shrink-0 transition-all duration-200 lg:block",
          isCollapsed ? "w-20" : "w-64"
        )}
      >
        <div className="sticky top-0 h-screen">{renderBody(isCollapsed)}</div>
      </aside>

      {isMobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] shadow-xl">
            {renderBody(false, true)}
          </aside>
        </div>
      )}
    </>
  );
}
