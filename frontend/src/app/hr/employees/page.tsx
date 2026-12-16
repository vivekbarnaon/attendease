"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  RotateCcw,
  Search,
  Users,
  X,
} from "lucide-react";
import { UserStatusBadge } from "@/components/admin/user-badges";
import { HrShell } from "@/components/hr/HrShell";
import { extractApiErrorMessage } from "@/lib/axios";
import { formatShortDate } from "@/lib/format";
import { getHrEmployees } from "@/services/hr.service";
import type { PaginationMeta } from "@/types/admin.types";
import type { AuthenticatedUser, DepartmentSummary } from "@/types/auth.types";

type StatusFilter = "ALL" | "ACTIVE" | "INACTIVE";

const DEFAULT_PAGINATION: PaginationMeta = {
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 1,
};

export default function HrEmployeesPage() {
  return (
    <HrShell>
      <HrEmployeesContent />
    </HrShell>
  );
}

function HrEmployeesContent() {
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);

  const [employees, setEmployees] = useState<AuthenticatedUser[]>([]);
  const [departments, setDepartments] = useState<DepartmentSummary[]>([]);
  const [pagination, setPagination] =
    useState<PaginationMeta>(DEFAULT_PAGINATION);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEmployee, setSelectedEmployee] =
    useState<AuthenticatedUser | null>(null);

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

    async function loadEmployees() {
      try {
        const data = await getHrEmployees({
          search: debouncedSearch || undefined,
          departmentId: departmentFilter || undefined,
          isActive:
            statusFilter === "ALL" ? undefined : statusFilter === "ACTIVE",
          page,
          limit: 10,
        });

        if (active) {
          setEmployees(data.employees);
          setDepartments(data.departments);
          setPagination(data.pagination);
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

    void loadEmployees();

    return () => {
      active = false;
    };
  }, [debouncedSearch, departmentFilter, statusFilter, page, reloadTick]);

  const handleResetFilters = () => {
    setIsLoading(true);
    setSearchInput("");
    setDebouncedSearch("");
    setDepartmentFilter("");
    setStatusFilter("ALL");
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-3 rounded-2xl border border-border bg-surface p-4 shadow-xs sm:grid-cols-12">
        <div className="relative sm:col-span-5">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search employees by name or email..."
            aria-label="Search employees"
            className="block w-full rounded-lg border border-border bg-background py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-slate-400 focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <div className="sm:col-span-4">
          <select
            value={departmentFilter}
            onChange={(e) => {
              setIsLoading(true);
              setDepartmentFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by department"
            className="block w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            <option value="">All Departments</option>
            {departments.map((dept) => (
              <option key={dept.id} value={dept.id}>
                {dept.name}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-3">
          <select
            value={statusFilter}
            onChange={(e) => {
              setIsLoading(true);
              setStatusFilter(e.target.value as StatusFilter);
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

      {isLoading ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface py-16 shadow-xs">
          <Loader2
            className="h-6 w-6 animate-spin text-primary"
            aria-hidden="true"
          />
          <p className="mt-3 text-sm text-muted">Loading employees...</p>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-surface p-8 text-center shadow-xs">
          <AlertCircle
            className="mx-auto h-7 w-7 text-red-600"
            aria-hidden="true"
          />
          <p className="mt-2 text-sm font-semibold text-foreground">{error}</p>
          <button
            type="button"
            onClick={() => {
              setIsLoading(true);
              setReloadTick((prev) => prev + 1);
            }}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Retry
          </button>
        </div>
      ) : employees.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-10 text-center shadow-xs">
          <Users
            className="mx-auto h-8 w-8 text-slate-400"
            aria-hidden="true"
          />
          <h2 className="mt-3 text-base font-semibold text-foreground">
            No employees found
          </h2>
          <p className="mt-1 text-sm text-muted">
            No employee records match your selected filters.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-4 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-semibold text-foreground hover:bg-slate-50"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-background text-xs font-semibold uppercase tracking-wider text-muted">
                  <th className="px-5 py-3.5">Employee</th>
                  <th className="px-5 py-3.5">Department</th>
                  <th className="px-5 py-3.5">Designation</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Joined</th>
                  <th className="px-5 py-3.5 text-right">Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {employees.map((emp) => (
                  <tr
                    key={emp.id}
                    className="transition-colors hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-foreground">{emp.name}</p>
                      <p className="text-xs text-muted">{emp.email}</p>
                    </td>
                    <td className="px-5 py-4 text-sm text-foreground">
                      {emp.department?.name ?? "Unassigned"}
                    </td>
                    <td className="px-5 py-4 text-sm text-muted">
                      {emp.designation ?? "—"}
                    </td>
                    <td className="px-5 py-4">
                      <UserStatusBadge user={emp} />
                    </td>
                    <td className="px-5 py-4 text-xs text-muted">
                      {formatShortDate(emp.createdAt)}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedEmployee(emp)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground hover:bg-slate-50"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col items-center justify-between gap-3 border-t border-border bg-background px-5 py-3.5 sm:flex-row">
            <p className="text-xs text-muted">
              Showing{" "}
              <span className="font-semibold text-foreground">
                {(pagination.page - 1) * pagination.limit + 1}
              </span>
              –
              <span className="font-semibold text-foreground">
                {Math.min(pagination.page * pagination.limit, pagination.total)}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-foreground">
                {pagination.total}
              </span>{" "}
              employees
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => {
                  setIsLoading(true);
                  setPage(pagination.page - 1);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground hover:bg-slate-50 disabled:opacity-50"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Previous
              </button>
              <span className="text-xs text-muted">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => {
                  setIsLoading(true);
                  setPage(pagination.page + 1);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground hover:bg-slate-50 disabled:opacity-50"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedEmployee && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="employee-profile-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-border pb-4">
              <div>
                <h3
                  id="employee-profile-title"
                  className="text-lg font-bold text-foreground"
                >
                  Employee Profile
                </h3>
                <p className="text-xs text-muted">Read-only HR view</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEmployee(null)}
                aria-label="Close profile modal"
                className="rounded-lg p-1.5 text-muted hover:bg-slate-100"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <dl className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-muted">Name</dt>
                <dd className="mt-1 text-sm font-semibold text-foreground">
                  {selectedEmployee.name}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Email</dt>
                <dd className="mt-1 break-all text-sm font-medium text-foreground">
                  {selectedEmployee.email}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Department</dt>
                <dd className="mt-1 text-sm font-medium text-foreground">
                  {selectedEmployee.department?.name ?? "Unassigned"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Designation</dt>
                <dd className="mt-1 text-sm font-medium text-foreground">
                  {selectedEmployee.designation ?? "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Account Status</dt>
                <dd className="mt-1">
                  <UserStatusBadge user={selectedEmployee} />
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Joining Date</dt>
                <dd className="mt-1 text-sm font-medium text-foreground">
                  {formatShortDate(selectedEmployee.createdAt)}
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex justify-end border-t border-border pt-4">
              <button
                type="button"
                onClick={() => setSelectedEmployee(null)}
                className="rounded-lg bg-foreground px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
