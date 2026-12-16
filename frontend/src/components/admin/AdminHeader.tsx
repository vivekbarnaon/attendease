"use client";

import { useState, type FormEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Bell, LogOut, Menu, Search, Shield } from "lucide-react";
import type { AuthenticatedUser } from "@/types/auth.types";

interface AdminHeaderProps {
  user: AuthenticatedUser | null;
  onOpenMobileMenu: () => void;
  onLogout: () => void;
  isLoggingOut: boolean;
}

const ROUTE_TITLES: Record<string, { title: string; subtitle: string }> = {
  "/admin": {
    title: "Admin Overview",
    subtitle: "Monitor workforce headcount, departments, and recent onboarding.",
  },
  "/admin/users": {
    title: "User Management",
    subtitle: "Invite HR and Employee accounts and manage access status.",
  },
  "/admin/attendance": {
    title: "Attendance Overview",
    subtitle:
      "Monitor organization-wide attendance, policy rules, and department metrics.",
  },
};

export function AdminHeader({
  user,
  onOpenMobileMenu,
  onLogout,
  isLoggingOut,
}: AdminHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [quickSearch, setQuickSearch] = useState("");
  const [showNotificationsTip, setShowNotificationsTip] = useState(false);

  const pageMeta = ROUTE_TITLES[pathname] ?? {
    title: "Admin Console",
    subtitle: "AttendEase organization administration.",
  };

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = quickSearch.trim();
    if (!trimmed) {
      router.push("/admin/users");
      return;
    }
    router.push(`/admin/users?search=${encodeURIComponent(trimmed)}`);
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
          <form
            onSubmit={handleSearchSubmit}
            className="relative hidden md:block"
          >
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={quickSearch}
              onChange={(event) => setQuickSearch(event.target.value)}
              placeholder="Search users..."
              aria-label="Quick search users"
              className="w-56 rounded-lg border border-border bg-background py-1.5 pl-9 pr-3 text-sm text-foreground placeholder:text-slate-400 transition-colors focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </form>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowNotificationsTip((prev) => !prev)}
              aria-label="Notifications"
              aria-expanded={showNotificationsTip}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-muted transition-colors hover:bg-slate-50 hover:text-foreground"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
            </button>

            {showNotificationsTip && (
              <div className="absolute right-0 mt-2 w-64 rounded-xl border border-border bg-surface p-3.5 shadow-lg">
                <p className="text-xs font-semibold text-foreground">
                  Notifications
                </p>
                <p className="mt-1 text-xs leading-5 text-muted">
                  Real-time notification feed will be added in the Notifications
                  module step.
                </p>
              </div>
            )}
          </div>

          {user && (
            <div className="hidden items-center gap-2.5 rounded-lg border border-border bg-background px-3 py-1.5 sm:flex">
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-orange-50 text-accent-orange">
                <Shield className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <div className="text-left leading-tight">
                <p className="text-xs font-semibold text-foreground">
                  {user.name}
                </p>
                <p className="text-[11px] text-muted">{user.email}</p>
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
