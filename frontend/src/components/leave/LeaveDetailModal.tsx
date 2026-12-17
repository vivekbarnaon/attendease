"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  CalendarClock,
  History,
  Loader2,
  X,
} from "lucide-react";
import {
  LeaveStatusBadge,
  LeaveTypeBadge,
} from "@/components/hr/hr-badges";
import { extractApiErrorMessage } from "@/lib/axios";
import { formatShortDate, formatTime } from "@/lib/format";
import { getLeaveDetail } from "@/services/leave.service";
import type { LeaveDetailData } from "@/types/hr.types";

interface LeaveDetailModalProps {
  leaveId: string;
  onClose: () => void;
}

const LEAVE_ACTION_LABELS: Record<string, string> = {
  LEAVE_APPLIED: "Application Submitted",
  LEAVE_APPROVED: "Leave Approved & Balance Deducted",
  LEAVE_REJECTED: "Leave Rejected",
  LEAVE_CANCELLED: "Leave Cancelled",
};

export function LeaveDetailModal({ leaveId, onClose }: LeaveDetailModalProps) {
  const [data, setData] = useState<LeaveDetailData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const result = await getLeaveDetail(leaveId);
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
  }, [leaveId]);

  const leave = data?.leaveRequest;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Leave application details"
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-border bg-surface shadow-xl">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-50 text-accent-orange">
              <CalendarClock className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Leave Application Details
              </h2>
              <p className="text-xs text-muted">
                Request summary, decision details, and audit timeline
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-muted hover:bg-stone-100 hover:text-foreground"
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
                Loading leave details...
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
          ) : leave ? (
            <div className="space-y-6">
              <div className="rounded-xl border border-border bg-background p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {leave.user?.name ?? "Personal Leave"}
                    </p>
                    <p className="text-xs text-muted">
                      {leave.user
                        ? `${leave.user.department?.name ?? "Unassigned"} · ${
                            leave.user.designation ?? leave.user.role ?? ""
                          }`
                        : `Applied on ${formatShortDate(leave.createdAt)}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <LeaveTypeBadge leaveType={leave.leaveType} />
                    <LeaveStatusBadge status={leave.status} />
                  </div>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-border pt-4 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-xs text-muted">Dates</dt>
                    <dd className="mt-0.5 font-medium text-foreground">
                      {formatShortDate(leave.startDate)} –{" "}
                      {formatShortDate(leave.endDate)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">Total Days</dt>
                    <dd className="mt-0.5 font-semibold text-foreground">
                      {leave.totalDays} {leave.totalDays === 1 ? "day" : "days"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">Submitted</dt>
                    <dd className="mt-0.5 font-medium text-foreground">
                      {formatShortDate(leave.createdAt)}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 rounded-lg border border-border bg-surface px-3 py-2.5 text-xs text-muted">
                  <span className="font-semibold text-foreground">Reason:</span>{" "}
                  {leave.reason}
                </div>

                {leave.reviewedBy && (
                  <p className="mt-3 text-xs text-muted">
                    Reviewed by{" "}
                    <span className="font-semibold text-foreground">
                      {leave.reviewedBy.name} ({leave.reviewedBy.role})
                    </span>
                    {leave.reviewedAt
                      ? ` on ${formatShortDate(leave.reviewedAt)}`
                      : ""}
                  </p>
                )}

                {leave.status === "REJECTED" && leave.rejectionReason && (
                  <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    <span className="font-semibold">Rejection reason:</span>{" "}
                    {leave.rejectionReason}
                  </div>
                )}

                {leave.status === "CANCELLED" && leave.cancelledAt && (
                  <p className="mt-3 text-xs text-muted">
                    Cancelled on {formatShortDate(leave.cancelledAt)} at{" "}
                    {formatTime(leave.cancelledAt)}
                  </p>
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
                    No audit entries recorded for this application yet.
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
                            {LEAVE_ACTION_LABELS[log.action] ?? log.action}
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
                        {typeof log.metadata?.rejectionReason === "string" && (
                          <p className="mt-1 text-red-700">
                            Reason: {log.metadata.rejectionReason}
                          </p>
                        )}
                        {log.metadata?.balanceRestored === true && (
                          <p className="mt-1 text-emerald-700">
                            Previously deducted balance restored (new remaining:{" "}
                            {String(log.metadata.restoredRemainingDays ?? "—")}{" "}
                            days)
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
