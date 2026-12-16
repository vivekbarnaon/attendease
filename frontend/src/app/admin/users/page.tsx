"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Search,
  UserPlus,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { CreateUserModal } from "@/components/admin/CreateUserModal";
import { UserTable } from "@/components/admin/UserTable";
import { useAuth } from "@/hooks/useAuth";
import { extractApiErrorMessage } from "@/lib/axios";
import { getAdminUsers, updateAdminUserStatus } from "@/services/admin.service";
import type { PaginationMeta } from "@/types/admin.types";
import type { AuthenticatedUser, UserRole } from "@/types/auth.types";

type RoleFilter = "ALL" | UserRole;
type StatusFilter = "ALL" | "ACTIVE" | "INACTIVE";

const DEFAULT_PAGINATION: PaginationMeta = {
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 1,
};

function AdminUsersContent({ initialQuery }: { initialQuery: string }) {
  const { user: currentUser } = useAuth();

  const [searchInput, setSearchInput] = useState(initialQuery);
  const [debouncedSearch, setDebouncedSearch] = useState(initialQuery);
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("ALL");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);

  const [users, setUsers] = useState<AuthenticatedUser[]>([]);
  const [pagination, setPagination] =
    useState<PaginationMeta>(DEFAULT_PAGINATION);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      const normalized = searchInput.trim();
      if (normalized !== debouncedSearch) {
        setIsLoading(true);
        setDebouncedSearch(normalized);
        setPage(1);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, debouncedSearch]);

  useEffect(() => {
    let active = true;

    async function loadUsers() {
      try {
        const data = await getAdminUsers({
          role: roleFilter === "ALL" ? undefined : roleFilter,
          isActive:
            statusFilter === "ALL" ? undefined : statusFilter === "ACTIVE",
          search: debouncedSearch || undefined,
          page,
          limit: 10,
        });

        if (active) {
          setUsers(data.users);
          setPagination(data.pagination);
          setLoadError(null);
        }
      } catch (error) {
        if (active) {
          setLoadError(extractApiErrorMessage(error));
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadUsers();

    return () => {
      active = false;
    };
  }, [roleFilter, statusFilter, debouncedSearch, page, reloadTick]);

  const triggerReload = () => {
    setIsLoading(true);
    setLoadError(null);
    setReloadTick((prev) => prev + 1);
  };

  const handleToggleStatus = async (targetUser: AuthenticatedUser) => {
    if (updatingUserId) return;
    setFeedback(null);
    setUpdatingUserId(targetUser.id);

    try {
      const result = await updateAdminUserStatus(
        targetUser.id,
        !targetUser.isActive
      );

      setUsers((prev) =>
        prev.map((item) => (item.id === result.user.id ? result.user : item))
      );
      setFeedback({
        type: "success",
        message: `${result.user.name}'s account has been ${result.user.isActive ? "activated" : "deactivated"}.`,
      });
    } catch (error) {
      setFeedback({
        type: "error",
        message: extractApiErrorMessage(error),
      });
    } finally {
      setUpdatingUserId(null);
    }
  };

  const handleUserCreated = (
    createdUser: AuthenticatedUser,
    message: string
  ) => {
    setFeedback({
      type: "success",
      message: `${message} (${createdUser.name} · ${createdUser.role} · Invitation Status: PENDING)`,
    });
    setPage(1);
    triggerReload();
  };

  const handleResetFilters = () => {
    setIsLoading(true);
    setSearchInput("");
    setDebouncedSearch("");
    setRoleFilter("ALL");
    setStatusFilter("ALL");
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-5 shadow-xs sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-bold text-foreground">
            Organization Directory
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            Manage HR and Employee access, check invitation statuses, and invite
            new team members.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsCreateModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-primary-hover"
        >
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          <span>Create User</span>
        </button>
      </div>

      {feedback && (
        <div
          role="alert"
          className={
            feedback.type === "success"
              ? "flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
              : "flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          }
        >
          <div className="flex items-start gap-2.5">
            {feedback.type === "success" ? (
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
            ) : (
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
            )}
            <span>{feedback.message}</span>
          </div>

          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss notification"
            className="rounded-md p-0.5 opacity-70 hover:opacity-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="grid gap-3 rounded-2xl border border-border bg-surface p-4 shadow-xs sm:grid-cols-12">
        <div className="relative sm:col-span-6">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search by full name or email..."
            aria-label="Search users by name or email"
            className="block w-full rounded-lg border border-border bg-background py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-slate-400 focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <div className="sm:col-span-3">
          <select
            value={roleFilter}
            onChange={(event) => {
              setIsLoading(true);
              setRoleFilter(event.target.value as RoleFilter);
              setPage(1);
            }}
            aria-label="Filter by role"
            className="block w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            <option value="ALL">All Roles</option>
            <option value="EMPLOYEE">Employee</option>
            <option value="HR">HR</option>
            <option value="ADMIN">Admin</option>
          </select>
        </div>

        <div className="sm:col-span-3">
          <select
            value={statusFilter}
            onChange={(event) => {
              setIsLoading(true);
              setStatusFilter(event.target.value as StatusFilter);
              setPage(1);
            }}
            aria-label="Filter by status"
            className="block w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive / Pending</option>
          </select>
        </div>
      </div>

      <UserTable
        users={users}
        pagination={pagination}
        currentUserId={currentUser?.id}
        isLoading={isLoading}
        error={loadError}
        updatingUserId={updatingUserId}
        onRetry={triggerReload}
        onResetFilters={handleResetFilters}
        onPageChange={(nextPage) => {
          setIsLoading(true);
          setPage(nextPage);
        }}
        onToggleStatus={(target) => void handleToggleStatus(target)}
      />

      <CreateUserModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onUserCreated={handleUserCreated}
      />
    </div>
  );
}

function AdminUsersSearchWrapper() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("search") ?? "";
  return <AdminUsersContent key={initialQuery} initialQuery={initialQuery} />;
}

export default function AdminUsersPage() {
  return (
    <AdminShell>
      <Suspense
        fallback={
          <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface py-16 shadow-xs">
            <Loader2
              className="h-6 w-6 animate-spin text-primary"
              aria-hidden="true"
            />
            <p className="mt-3 text-sm text-muted">Loading user directory...</p>
          </div>
        }
      >
        <AdminUsersSearchWrapper />
      </Suspense>
    </AdminShell>
  );
}
