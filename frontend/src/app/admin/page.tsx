"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Building2,
  Loader2,
  RotateCcw,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
  UserX,
} from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminStatCard } from "@/components/admin/AdminStatCard";
import {
  RoleBadge,
  UserStatusBadge,
  formatShortDate,
} from "@/components/admin/user-badges";
import { extractApiErrorMessage } from "@/lib/axios";
import { getAdminOverview } from "@/services/admin.service";
import type {
  AdminOverviewData,
  RecentActivityItem,
} from "@/types/admin.types";

function describeActivity(item: RecentActivityItem): string {
  if (item.status === "ACCEPTED") {
    return `Account activated by ${item.user.name}`;
  }
  if (item.status === "EXPIRED") {
    return `Invitation expired for ${item.user.name}`;
  }
  if (item.status === "REVOKED") {
    return `Invitation revoked for ${item.user.name}`;
  }
  return `Invitation sent to ${item.user.name}`;
}

export default function AdminOverviewPage() {
  return (
    <AdminShell>
      <AdminOverviewContent />
    </AdminShell>
  );
}

function AdminOverviewContent() {
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;

    async function fetchOverview() {
      try {
        const data = await getAdminOverview();
        if (active) {
          setOverview(data);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(extractApiErrorMessage(err));
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void fetchOverview();

    return () => {
      active = false;
    };
  }, [reloadTick]);

  const handleRetry = () => {
    setIsLoading(true);
    setError(null);
    setReloadTick((prev) => prev + 1);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface py-20 shadow-xs">
        <Loader2
          className="h-7 w-7 animate-spin text-primary"
          aria-hidden="true"
        />
        <p className="mt-3 text-sm text-muted">
          Loading organization overview...
        </p>
      </div>
    );
  }

  if (error || !overview) {
    return (
      <div className="rounded-2xl border border-red-200 bg-surface p-8 text-center shadow-xs">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="mt-3 text-base font-semibold text-foreground">
          Unable to load Admin overview
        </h2>
        <p className="mt-1 text-sm text-muted">
          {error ?? "Unexpected empty response."}
        </p>
        <button
          type="button"
          onClick={handleRetry}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Retry
        </button>
      </div>
    );
  }

  const totalWorkforce =
    overview.stats.totalEmployees + overview.stats.totalHr || 1;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard
          label="Total Employees"
          value={overview.stats.totalEmployees}
          helperText="Registered employee accounts"
          icon={Users}
          tone="blue"
        />
        <AdminStatCard
          label="Total HR Members"
          value={overview.stats.totalHr}
          helperText="HR & operations accounts"
          icon={ShieldCheck}
          tone="slate"
        />
        <AdminStatCard
          label="Active Users"
          value={overview.stats.activeUsers}
          helperText="Verified & enabled accounts"
          icon={UserCheck}
          tone="emerald"
        />
        <AdminStatCard
          label="Inactive Users"
          value={overview.stats.inactiveUsers}
          helperText="Pending invite or deactivated"
          icon={UserX}
          tone="amber"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <h2 className="text-base font-bold text-foreground">
                Recent User Registrations
              </h2>
              <p className="text-xs text-muted">
                Latest accounts created in your organization
              </p>
            </div>
            <Link
              href="/admin/users"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary transition-colors hover:text-primary-hover"
            >
              Manage Users
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {overview.recentUsers.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-muted">No users registered yet.</p>
              <Link
                href="/admin/users"
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-primary"
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                Invite your first user
              </Link>
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs font-semibold uppercase tracking-wider text-muted">
                    <th className="pb-2.5">User</th>
                    <th className="pb-2.5">Role</th>
                    <th className="pb-2.5">Department</th>
                    <th className="pb-2.5">Status</th>
                    <th className="pb-2.5 text-right">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {overview.recentUsers.map((recentUser) => (
                    <tr key={recentUser.id}>
                      <td className="py-3 pr-3">
                        <p className="font-semibold text-foreground">
                          {recentUser.name}
                        </p>
                        <p className="text-xs text-muted">{recentUser.email}</p>
                      </td>
                      <td className="py-3 pr-3">
                        <RoleBadge role={recentUser.role} />
                      </td>
                      <td className="py-3 pr-3 text-xs text-muted">
                        {recentUser.department?.name ?? "Unassigned"}
                      </td>
                      <td className="py-3 pr-3">
                        <UserStatusBadge user={recentUser} />
                      </td>
                      <td className="py-3 text-right text-xs text-muted">
                        {formatShortDate(recentUser.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <div>
              <h2 className="text-base font-bold text-foreground">
                Department-Wise Workforce
              </h2>
              <p className="text-xs text-muted">
                Live user distribution across departments
              </p>
            </div>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-50 text-accent-orange">
              <Building2 className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>

          {overview.departments.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-muted">
                No departments created yet. Departments appear automatically when
                you invite HR or Employee users.
              </p>
            </div>
          ) : (
            <ul className="mt-4 space-y-4">
              {overview.departments.map((dept) => {
                const percentage = Math.min(
                  100,
                  Math.round((dept.userCount / totalWorkforce) * 100)
                );

                return (
                  <li key={dept.id}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-foreground">
                        {dept.name}
                      </span>
                      <span className="text-xs font-semibold text-muted">
                        {dept.userCount}{" "}
                        {dept.userCount === 1 ? "member" : "members"}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-300"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-foreground">
              <Activity className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold text-foreground">
                Recent System Activity
              </h2>
              <p className="text-xs text-muted">
                Account invitations and activation events (Full Audit Logs
                module coming soon)
              </p>
            </div>
          </div>

          <Link
            href="/admin/users"
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-primary-hover"
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            Invite User
          </Link>
        </div>

        {overview.recentActivity.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">
            No recent invitation or activation events recorded yet.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-border">
            {overview.recentActivity.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-medium text-foreground">
                    {describeActivity(item)}{" "}
                    <span className="text-xs font-normal text-muted">
                      ({item.user.role} · {item.user.email})
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={
                      item.status === "ACCEPTED"
                        ? "rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700"
                        : item.status === "PENDING"
                          ? "rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700"
                          : "rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-muted"
                    }
                  >
                    {item.status}
                  </span>
                  <span className="text-xs text-muted">
                    {formatShortDate(item.acceptedAt ?? item.createdAt)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
