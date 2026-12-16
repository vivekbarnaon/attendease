"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RotateCcw,
  Search,
} from "lucide-react";
import { HrShell } from "@/components/hr/HrShell";
import { AttendanceStatusBadge } from "@/components/hr/hr-badges";
import { extractApiErrorMessage } from "@/lib/axios";
import {
  formatDurationMinutes,
  formatShortDate,
  formatTime,
} from "@/lib/format";
import { getWorkforceAttendance } from "@/services/hr.service";
import type { PaginationMeta } from "@/types/admin.types";
import type { DepartmentSummary } from "@/types/auth.types";
import type { AttendanceRecord, AttendanceStatus } from "@/types/hr.types";

const DEFAULT_PAGINATION: PaginationMeta = {
  total: 0,
  page: 1,
  limit: 15,
  totalPages: 1,
};

export default function HrAttendancePage() {
  return (
    <HrShell>
      <HrAttendanceContent />
    </HrShell>
  );
}

function HrAttendanceContent() {
  const [dateFilter, setDateFilter] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | AttendanceStatus>("");
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);

  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [departments, setDepartments] = useState<DepartmentSummary[]>([]);
  const [pagination, setPagination] =
    useState<PaginationMeta>(DEFAULT_PAGINATION);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

    async function loadAttendance() {
      try {
        const data = await getWorkforceAttendance({
          date: dateFilter || undefined,
          search: debouncedSearch || undefined,
          departmentId: departmentFilter || undefined,
          status: statusFilter || undefined,
          page,
          limit: 15,
        });

        if (active) {
          setRecords(data.records);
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

    void loadAttendance();

    return () => {
      active = false;
    };
  }, [
    dateFilter,
    debouncedSearch,
    departmentFilter,
    statusFilter,
    page,
    reloadTick,
  ]);

  const handleResetFilters = () => {
    setIsLoading(true);
    setDateFilter("");
    setSearchInput("");
    setDebouncedSearch("");
    setDepartmentFilter("");
    setStatusFilter("");
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-3 rounded-2xl border border-border bg-surface p-4 shadow-xs sm:grid-cols-12">
        <div className="relative sm:col-span-4">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search employee name or email..."
            aria-label="Search employee attendance"
            className="block w-full rounded-lg border border-border bg-background py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-slate-400 focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <div className="sm:col-span-3">
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => {
              setIsLoading(true);
              setDateFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by date"
            className="block w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <div className="sm:col-span-3">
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

        <div className="sm:col-span-2">
          <select
            value={statusFilter}
            onChange={(e) => {
              setIsLoading(true);
              setStatusFilter(e.target.value as "" | AttendanceStatus);
              setPage(1);
            }}
            aria-label="Filter by attendance status"
            className="block w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            <option value="">All Status</option>
            <option value="PRESENT">Present</option>
            <option value="HALF_DAY">Half Day</option>
            <option value="ABSENT">Absent</option>
            <option value="ON_LEAVE">On Leave</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface py-16 shadow-xs">
          <Loader2
            className="h-6 w-6 animate-spin text-primary"
            aria-hidden="true"
          />
          <p className="mt-3 text-sm text-muted">
            Loading attendance records...
          </p>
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
      ) : records.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-10 text-center shadow-xs">
          <CalendarCheck
            className="mx-auto h-8 w-8 text-slate-400"
            aria-hidden="true"
          />
          <h2 className="mt-3 text-base font-semibold text-foreground">
            No attendance records found
          </h2>
          <p className="mt-1 text-sm text-muted">
            No check-in logs match your current filters yet.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-4 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-semibold text-foreground hover:bg-slate-50"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-background text-xs font-semibold uppercase tracking-wider text-muted">
                  <th className="px-5 py-3.5">Employee</th>
                  <th className="px-5 py-3.5">Department</th>
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5">Check-In</th>
                  <th className="px-5 py-3.5">Check-Out</th>
                  <th className="px-5 py-3.5">Working Hours</th>
                  <th className="px-5 py-3.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {records.map((row) => (
                  <tr
                    key={row.id}
                    className="transition-colors hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-foreground">
                        {row.user?.name ?? "User"}
                      </p>
                      <p className="text-xs text-muted">
                        {row.user?.email ?? "—"}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-sm text-foreground">
                      {row.user?.department?.name ?? "Unassigned"}
                    </td>
                    <td className="px-5 py-4 text-xs text-muted">
                      {formatShortDate(row.date)}
                    </td>
                    <td className="px-5 py-4 text-xs font-medium text-foreground">
                      {formatTime(row.checkIn)}
                    </td>
                    <td className="px-5 py-4 text-xs font-medium text-foreground">
                      {formatTime(row.checkOut)}
                    </td>
                    <td className="px-5 py-4 text-xs font-semibold text-foreground">
                      {formatDurationMinutes(row.workingMinutes)}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <AttendanceStatusBadge status={row.status} />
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
              records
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
    </div>
  );
}
