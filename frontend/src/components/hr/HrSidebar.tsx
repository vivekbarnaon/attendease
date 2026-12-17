"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Bell,
  CalendarCheck,
  CalendarClock,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Clock,
  Clock3,
  LayoutDashboard,
  LogOut,
  Timer,
  UserCheck,
  UserCircle,
  Users,
  X,
} from "lucide-react";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/cn";

interface HrNavItem {
  label: string;
  href?: string;
  icon: LucideIcon;
  comingSoon?: boolean;
}

const WORKFORCE_NAV: readonly HrNavItem[] = [
  { label: "Overview", href: "/hr", icon: LayoutDashboard },
  { label: "Employee Management", href: "/hr/employees", icon: Users },
  { label: "Attendance Management", href: "/hr/attendance", icon: CalendarCheck },
  { label: "Leave Management", href: "/hr/leaves", icon: CalendarClock },
  { label: "Working Hours", href: "/hr/working-hours", icon: Timer },
  { label: "Reports", href: "/hr/reports", icon: BarChart3 },
];

const PERSONAL_NAV: readonly HrNavItem[] = [
  { label: "My Attendance", href: "/hr/my-attendance", icon: Clock3 },
  { label: "My Leave", href: "/hr/my-leave", icon: CalendarPlus },
  { label: "Notifications", href: "/hr/notifications", icon: Bell },
  { label: "My Profile", icon: UserCircle, comingSoon: true },
];

interface HrSidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  onLogout: () => void;
  isLoggingOut: boolean;
}

export function HrSidebar({
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile,
  onLogout,
  isLoggingOut,
}: HrSidebarProps) {
  const pathname = usePathname();

  const renderNavGroup = (
    title: string,
    items: readonly HrNavItem[],
    collapsed: boolean
  ) => (
    <div>
      {!collapsed && (
        <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          {title}
        </p>
      )}
      <div className="space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href !== undefined &&
            (item.href === "/hr"
              ? pathname === "/hr"
              : pathname.startsWith(item.href));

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
      </div>
    </div>
  );

  const renderSidebarBody = (collapsed: boolean, isMobile = false) => (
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
          href="/hr"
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
                HR Portal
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
        aria-label="HR sidebar navigation"
        className="relative flex-1 space-y-5 overflow-y-auto px-3 py-4"
      >
        {renderNavGroup("Workforce", WORKFORCE_NAV, collapsed)}
        {renderNavGroup("Personal", PERSONAL_NAV, collapsed)}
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
          {!collapsed && <span>{isLoggingOut ? "Signing out..." : "Logout"}</span>}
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
        <div className="sticky top-0 h-screen">
          {renderSidebarBody(isCollapsed)}
        </div>
      </aside>

      {isMobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] shadow-xl">
            {renderSidebarBody(false, true)}
          </aside>
        </div>
      )}
    </>
  );
}
