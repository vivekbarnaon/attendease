"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Clock, Loader2, LogOut } from "lucide-react";
import { siteConfig } from "@/config/site";
import { useAuth } from "@/hooks/useAuth";

interface PendingDashboardShellProps {
  title: string;
  description: string;
}

export function PendingDashboardShell({
  title,
  description,
}: PendingDashboardShellProps) {
  const { user, logoutUser } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setLogoutError(null);
    setIsLoggingOut(true);

    try {
      await logoutUser();
    } catch (error) {
      setLogoutError(
        error instanceof Error
          ? error.message
          : "Unable to sign out right now. Please try again."
      );
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-white">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-lg font-bold tracking-tight">
              {siteConfig.name}
            </span>
          </Link>

          <div className="flex items-center gap-3">
            {user && (
              <div className="hidden text-right sm:block">
                <p className="text-sm font-semibold text-foreground">
                  {user.name}
                </p>
                <p className="text-xs text-muted">{user.role}</p>
              </div>
            )}

            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3.5 py-2 text-sm font-medium text-foreground transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoggingOut ? (
                <Loader2
                  className="h-4 w-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <LogOut className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{isLoggingOut ? "Signing out..." : "Logout"}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        {logoutError && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <span>{logoutError}</span>
          </div>
        )}

        <section className="rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Authenticated via HttpOnly Session
          </div>

          <h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground">
            {title}
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted">{description}</p>

          {user && (
            <dl className="mt-6 grid gap-4 rounded-xl border border-border bg-background p-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium text-muted">Full Name</dt>
                <dd className="mt-1 text-sm font-semibold text-foreground">
                  {user.name}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted">Email</dt>
                <dd className="mt-1 text-sm font-semibold text-foreground">
                  {user.email}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted">
                  Verified Database Role
                </dt>
                <dd className="mt-1 text-sm font-semibold text-primary">
                  {user.role}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted">
                  Department &amp; Designation
                </dt>
                <dd className="mt-1 text-sm font-semibold text-foreground">
                  {user.department?.name ?? "Unassigned"}
                  {user.designation ? ` · ${user.designation}` : ""}
                </dd>
              </div>
            </dl>
          )}
        </section>
      </main>
    </div>
  );
}
