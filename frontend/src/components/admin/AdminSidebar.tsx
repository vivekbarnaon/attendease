"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Bell,
  Building2,
  CalendarCheck,
  CalendarClock,
  Clock,
  FileText,
  LayoutDashboard,
  LogOut,
  Settings,
  Users,
  X,
} from "lucide-react";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/cn";

interface SidebarNavItem {
  label: string;
  href?: string;
  icon: LucideIcon;
  comingSoon?: boolean;
}

const ADMIN_NAV_ITEMS: readonly SidebarNavItem[] = [
  { label: "Overview", href: "/admin", icon: LayoutDashboard },
  { label: "User Management", href: "/admin/users", icon: Users },
  { label: "Department Management", icon: Building2, comingSoon: true },
  {
    label: "Attendance Overview",
    href: "/admin/attendance",
    icon: CalendarCheck,
  },
  {
    label: "Leave Overview",
    href: "/admin/leaves",
    icon: CalendarClock,
  },
  {
    label: "Reports & Analytics",
    href: "/admin/reports",
    icon: BarChart3,
  },
  {
    label: "Notifications",
    href: "/admin/notifications",
    icon: Bell,
  },
  { label: "Audit Logs", icon: FileText, comingSoon: true },
  { label: "Settings", icon: Settings, comingSoon: true },
];

interface AdminSidebarProps {
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  onLogout: () => void;
  isLoggingOut: boolean;
}

export function AdminSidebar({
  isMobileOpen,
  onCloseMobile,
  onLogout,
  isLoggingOut,
}: AdminSidebarProps) {
  const pathname = usePathname();

  const renderSidebarContent = () => (
    <div className="relative flex h-full flex-col overflow-hidden bg-editorial-dark text-white">
      <div
        className="sunset-dark-glow pointer-events-none absolute inset-0 opacity-55"
        aria-hidden="true"
      />
      <div className="relative flex h-16 items-center justify-between border-b border-white/10 px-5">
        <Link
          href="/admin"
          onClick={onCloseMobile}
          className="flex items-center gap-2.5"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 text-editorial-dark shadow-xs">
            <Clock className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-base font-bold tracking-tight text-white">
              {siteConfig.name}
            </p>
            <p className="text-[11px] font-medium text-slate-400">
              Admin Console
            </p>
          </div>
        </Link>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation sidebar"
          className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <nav
        aria-label="Admin sidebar navigation"
        className="relative flex-1 space-y-1 overflow-y-auto px-3 py-4"
      >
        {ADMIN_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href !== undefined &&
            (item.href === "/admin"
              ? pathname === "/admin"
              : pathname.startsWith(item.href));

          if (!item.href || item.comingSoon) {
            return (
              <div
                key={item.label}
                aria-disabled="true"
                title="Coming soon in a future step"
                className="flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-400/80 select-none"
              >
                <span className="flex min-w-0 flex-1 items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </span>
                <span className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-300">
                  Soon
                </span>
              </div>
            );
          }

          return (
            <Link
              key={item.label}
              href={item.href}
              onClick={onCloseMobile}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-gradient-to-r from-amber-400 to-orange-500 font-semibold text-editorial-dark shadow-xs"
                  : "text-slate-300 hover:bg-white/10 hover:text-white"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="relative border-t border-white/10 p-3">
        <button
          type="button"
          onClick={onLogout}
          disabled={isLoggingOut}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{isLoggingOut ? "Signing out..." : "Logout"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 lg:block">
        <div className="sticky top-0 h-screen">{renderSidebarContent()}</div>
      </aside>

      {isMobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] shadow-xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}
    </>
  );
}
