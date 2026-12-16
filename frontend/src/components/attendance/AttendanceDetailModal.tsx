"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Clock,
  History,
  Loader2,
  X,
} from "lucide-react";
import { AttendanceStatusBadge } from "@/components/hr/hr-badges";
import { extractApiErrorMessage } from "@/lib/axios";
import {
  formatDurationMinutes,
  formatShortDate,
  formatTime,
} from "@/lib/format";
import { getAttendanceDetail } from "@/services/attendance.service";
import type { AttendanceDetailData } from "@/types/hr.types";

interface AttendanceDetailModalProps {
  attendanceId: string;
  onClose: () => void;
}

const ACTION_LABELS: Record<string, string> = {
  ATTENDANCE_CHECK_IN: "Checked In",
  ATTENDANCE_CHECK_OUT: "Checked Out",
  ATTENDANCE_MANUAL_UPDATE: "Manual Correction",
  ATTENDANCE_STATUS_CHANGED: "Status Changed",
};

export function AttendanceDetailModal({
  attendanceId,
  onClose,
}: AttendanceDetailModalProps) {
  const [data, setData] = useState<AttendanceDetailData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const result = await getAttendanceDetail(attendanceId);
        if (!active) return;
        setData(result);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(extractApiErrorMessage(err));
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [attendanceId]);

  const record = data?.attendance;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Attendance record details"
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-border bg-surface shadow-xl">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-50 text-accent-orange">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Attendance Record Details
              </h2>
              <p className="text-xs text-muted">
                Timestamps, working duration, and audit history
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-muted hover:bg-slate-100 hover:text-foreground"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2
                className="h-6 w-6 animate-spin text-primary"
                aria-hidden="true"
              />
              <p className="mt-2 text-sm text-muted">
                Loading attendance details...
              </p>
            </div>
          ) : error ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{error}</span>
            </div>
          ) : record ? (
            <div className="space-y-6">
              <div className="rounded-xl border border-border bg-background p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {record.user?.name ?? "Personal Record"}
                    </p>
                    <p className="text-xs text-muted">
                      {record.user
                        ? `${record.user.department?.name ?? "Unassigned"} · ${
                            record.user.designation ?? record.user.role ?? ""
                          }`
                        : formatShortDate(record.date)}
                    </p>
                  </div>
                  <AttendanceStatusBadge status={record.status} />
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-border pt-4 text-sm sm:grid-cols-4">
                  <div>
                    <dt className="text-xs text-muted">Date</dt>
                    <dd className="mt-0.5 font-medium text-foreground">
                      {formatShortDate(record.date)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">Check-In</dt>
                    <dd className="mt-0.5 font-medium text-foreground">
                      {formatTime(record.checkIn)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">Check-Out</dt>
                    <dd className="mt-0.5 font-medium text-foreground">
                      {formatTime(record.checkOut)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">Total Hours</dt>
                    <dd className="mt-0.5 font-semibold text-foreground">
                      {formatDurationMinutes(record.workingMinutes)}
                    </dd>
                  </div>
                </dl>

                {record.notes && (
                  <div className="mt-4 rounded-lg border border-border bg-surface px-3 py-2 text-xs text-muted">
                    <span className="font-semibold text-foreground">
                      Remarks:
                    </span>{" "}
                    {record.notes}
                  </div>
                )}
              </div>

              <div>
                <div className="mb-3 flex items-center gap-2">
                  <History
                    className="h-4 w-4 text-primary"
                    aria-hidden="true"
                  />
                  <h3 className="text-sm font-semibold text-foreground">
                    Audit Log Timeline
                  </h3>
                </div>

                {data.auditLogs.length === 0 ? (
                  <p className="rounded-xl border border-border bg-background px-4 py-6 text-center text-xs text-muted">
                    No audit trail entries recorded for this record yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {data.auditLogs.map((log) => (
                      <div
                        key={log.id}
                        className="rounded-xl border border-border bg-background px-4 py-3 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-foreground">
                            {ACTION_LABELS[log.action] ?? log.action}
                          </span>
                          <span className="text-muted">
                            {formatShortDate(log.createdAt)} ·{" "}
                            {formatTime(log.createdAt)}
                          </span>
                        </div>
                        <p className="mt-1 text-muted">
                          By{" "}
                          <span className="font-medium text-foreground">
                            {log.actor
                              ? `${log.actor.name} (${log.actor.role})`
                              : "System"}
                          </span>
                        </p>
                        {typeof log.metadata?.remarks === "string" && (
                          <p className="mt-1 text-muted">
                            Note: {log.metadata.remarks}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
