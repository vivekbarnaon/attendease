"use client";

import { useState } from "react";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  Power,
  RotateCcw,
  Users,
  X,
} from "lucide-react";
import {
  RoleBadge,
  UserStatusBadge,
  formatShortDate,
} from "@/components/admin/user-badges";
import type { PaginationMeta } from "@/types/admin.types";
import type { AuthenticatedUser } from "@/types/auth.types";

interface UserTableProps {
  users: AuthenticatedUser[];
  pagination: PaginationMeta;
  currentUserId: string | undefined;
  isLoading: boolean;
  error: string | null;
  updatingUserId: string | null;
  onRetry: () => void;
  onResetFilters: () => void;
  onPageChange: (page: number) => void;
  onToggleStatus: (user: AuthenticatedUser) => void;
}

export function UserTable({
  users,
  pagination,
  currentUserId,
  isLoading,
  error,
  updatingUserId,
  onRetry,
  onResetFilters,
  onPageChange,
  onToggleStatus,
}: UserTableProps) {
  const [selectedUser, setSelectedUser] = useState<AuthenticatedUser | null>(
    null
  );

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface py-16 shadow-xs">
        <Loader2
          className="h-6 w-6 animate-spin text-primary"
          aria-hidden="true"
        />
        <p className="mt-3 text-sm text-muted">Loading users...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-surface p-8 text-center shadow-xs">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
        </div>
        <h3 className="mt-3 text-base font-semibold text-foreground">
          Failed to load users
        </h3>
        <p className="mt-1 text-sm text-muted">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Retry
        </button>
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-10 text-center shadow-xs">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-muted">
          <Users className="h-5 w-5" aria-hidden="true" />
        </div>
        <h3 className="mt-3 text-base font-semibold text-foreground">
          No users found
        </h3>
        <p className="mt-1 text-sm text-muted">
          No accounts match your current search or filter criteria.
        </p>
        <button
          type="button"
          onClick={onResetFilters}
          className="mt-5 inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-slate-50"
        >
          Clear Filters
        </button>
      </div>
    );
  }

  const startItem = (pagination.page - 1) * pagination.limit + 1;
  const endItem = Math.min(pagination.page * pagination.limit, pagination.total);

  return (
    <>
      <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-background text-xs font-semibold uppercase tracking-wider text-muted">
                <th className="px-5 py-3.5">User</th>
                <th className="px-5 py-3.5">Role</th>
                <th className="px-5 py-3.5">Department &amp; Designation</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Created</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border">
              {users.map((user) => {
                const isSelf = user.id === currentUserId;
                const isUpdating = updatingUserId === user.id;

                return (
                  <tr
                    key={user.id}
                    className="transition-colors hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-foreground">
                        {user.name}
                      </p>
                      <p className="text-xs text-muted">{user.email}</p>
                    </td>

                    <td className="px-5 py-4">
                      <RoleBadge role={user.role} />
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-medium text-foreground">
                        {user.department?.name ?? "Unassigned"}
                      </p>
                      <p className="text-xs text-muted">
                        {user.designation ?? "No designation"}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <UserStatusBadge user={user} />
                    </td>

                    <td className="px-5 py-4 text-xs text-muted">
                      {formatShortDate(user.createdAt)}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedUser(user)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          View
                        </button>

                        <button
                          type="button"
                          disabled={isSelf || isUpdating}
                          onClick={() => onToggleStatus(user)}
                          title={
                            isSelf
                              ? "You cannot deactivate your own Admin account"
                              : user.isActive
                                ? "Deactivate account"
                                : "Activate account"
                          }
                          className={
                            user.isActive
                              ? "inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                              : "inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
                          }
                        >
                          {isUpdating ? (
                            <Loader2
                              className="h-3.5 w-3.5 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <Power
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          )}
                          <span>
                            {user.isActive ? "Deactivate" : "Activate"}
                          </span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col items-center justify-between gap-3 border-t border-border bg-background px-5 py-3.5 sm:flex-row">
          <p className="text-xs text-muted">
            Showing <span className="font-semibold text-foreground">{startItem}</span>
            –<span className="font-semibold text-foreground">{endItem}</span> of{" "}
            <span className="font-semibold text-foreground">
              {pagination.total}
            </span>{" "}
            users
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => onPageChange(pagination.page - 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Previous
            </button>

            <span className="text-xs font-medium text-muted">
              Page {pagination.page} of {pagination.totalPages}
            </span>

            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => onPageChange(pagination.page + 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {selectedUser && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="user-details-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-lg rounded-2xl border border-border bg-surface p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
              <div>
                <h3
                  id="user-details-title"
                  className="text-lg font-bold text-foreground"
                >
                  User Account Details
                </h3>
                <p className="text-xs text-muted">
                  Verified record from AttendEase database
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                aria-label="Close user details"
                className="rounded-lg p-1.5 text-muted transition-colors hover:bg-slate-100 hover:text-foreground"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <dl className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium text-muted">Full Name</dt>
                <dd className="mt-1 text-sm font-semibold text-foreground">
                  {selectedUser.name}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted">Email</dt>
                <dd className="mt-1 text-sm font-medium text-foreground break-all">
                  {selectedUser.email}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted">Role</dt>
                <dd className="mt-1">
                  <RoleBadge role={selectedUser.role} />
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted">Status</dt>
                <dd className="mt-1">
                  <UserStatusBadge user={selectedUser} />
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted">Department</dt>
                <dd className="mt-1 text-sm font-medium text-foreground">
                  {selectedUser.department?.name ?? "Unassigned"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted">Designation</dt>
                <dd className="mt-1 text-sm font-medium text-foreground">
                  {selectedUser.designation ?? "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted">
                  Email Verified
                </dt>
                <dd className="mt-1 text-sm font-medium text-foreground">
                  {selectedUser.isEmailVerified ? "Yes" : "Pending Setup"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted">Created On</dt>
                <dd className="mt-1 text-sm font-medium text-foreground">
                  {formatShortDate(selectedUser.createdAt)}
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex justify-end border-t border-border pt-4">
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="rounded-lg bg-foreground px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
