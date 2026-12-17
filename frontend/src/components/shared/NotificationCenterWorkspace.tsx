"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Bell,
  CalendarClock,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Loader2,
  RotateCcw,
  ShieldAlert,
  Trash2,
  UserCheck,
} from "lucide-react";
import { extractApiErrorMessage } from "@/lib/axios";
import { formatShortDate, formatTime } from "@/lib/format";
import {
  deleteNotification,
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/services/notification.service";
import type { PaginationMeta } from "@/types/admin.types";
import type { NotificationRecord, NotificationType } from "@/types/hr.types";

const TYPE_LABELS: Record<NotificationType, string> = {
  USER_INVITED: "Staff Invitation",
  ACCOUNT_STATUS_CHANGED: "Account Status",
  LEAVE_APPLIED: "Leave Applied",
  LEAVE_APPROVED: "Leave Approved",
  LEAVE_REJECTED: "Leave Rejected",
  LEAVE_CANCELLED: "Leave Cancelled",
  ATTENDANCE_CORRECTED: "Attendance Update",
  ADMIN_POLICY_UPDATED: "Admin Policy Update",
};

function getTypeStyle(type: NotificationType) {
  switch (type) {
    case "LEAVE_APPROVED":
    case "USER_INVITED":
    case "ACCOUNT_STATUS_CHANGED":
      return {
        icon: type.startsWith("LEAVE") ? CalendarClock : UserCheck,
        badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
        iconBg: "bg-emerald-50 text-emerald-600",
      };
    case "LEAVE_REJECTED":
      return {
        icon: CalendarClock,
        badgeClass: "bg-red-50 text-red-700 border-red-200",
        iconBg: "bg-red-50 text-red-600",
      };
    case "LEAVE_APPLIED":
    case "LEAVE_CANCELLED":
      return {
        icon: CalendarClock,
        badgeClass: "bg-orange-50 text-accent-orange border-orange-200",
        iconBg: "bg-orange-50 text-accent-orange",
      };
    case "ATTENDANCE_CORRECTED":
      return {
        icon: Clock3,
        badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
        iconBg: "bg-amber-50 text-amber-600",
      };
    default:
      return {
        icon: ShieldAlert,
        badgeClass: "bg-stone-100 text-foreground border-border",
        iconBg: "bg-stone-100 text-foreground",
      };
  }
}

export function NotificationCenterWorkspace() {
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [typeFilter, setTypeFilter] = useState<"" | NotificationType>("");
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);

  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pagination, setPagination] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: 15,
    totalPages: 1,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      setIsLoading(true);
      try {
        const res = await getNotifications({
          page,
          limit: 15,
          unreadOnly: unreadOnly ? true : undefined,
          type: typeFilter || undefined,
        });
        if (!active) return;
        setNotifications(res.notifications);
        setUnreadCount(res.unreadCount);
        setPagination(res.pagination);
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
  }, [page, unreadOnly, typeFilter, reloadTick]);

  const handleMarkRead = async (item: NotificationRecord) => {
    if (busyId || item.isRead) return;
    setBusyId(item.id);
    setFeedback(null);
    try {
      await markNotificationRead(item.id);
      setReloadTick((prev) => prev + 1);
    } catch (err) {
      setFeedback({
        type: "error",
        message: extractApiErrorMessage(err),
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkAllRead = async () => {
    if (isMarkingAll || unreadCount === 0) return;
    setIsMarkingAll(true);
    setFeedback(null);
    try {
      const updated = await markAllNotificationsRead();
      setFeedback({
        type: "success",
        message: `Marked ${updated} notification(s) as read.`,
      });
      setReloadTick((prev) => prev + 1);
    } catch (err) {
      setFeedback({
        type: "error",
        message: extractApiErrorMessage(err),
      });
    } finally {
      setIsMarkingAll(false);
    }
  };

  const handleDelete = async (item: NotificationRecord) => {
    if (busyId) return;
    setBusyId(item.id);
    setFeedback(null);
    try {
      await deleteNotification(item.id);
      setFeedback({
        type: "success",
        message: "Notification deleted.",
      });
      setReloadTick((prev) => prev + 1);
    } catch (err) {
      setFeedback({
        type: "error",
        message: extractApiErrorMessage(err),
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Top Filter & Actions Bar */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl border border-border bg-background p-1">
            <button
              type="button"
              onClick={() => {
                setUnreadOnly(false);
                setPage(1);
              }}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                !unreadOnly
                  ? "bg-primary text-white"
                  : "text-muted hover:text-foreground"
              }`}
            >
              All ({pagination.total})
            </button>
            <button
              type="button"
              onClick={() => {
                setUnreadOnly(true);
                setPage(1);
              }}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                unreadOnly
                  ? "bg-primary text-white"
                  : "text-muted hover:text-foreground"
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>

          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value as "" | NotificationType);
              setPage(1);
            }}
            aria-label="Filter by notification category"
            className="h-10 rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground focus:border-primary focus:outline-none"
          >
            <option value="">All Categories</option>
            {Object.entries(TYPE_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          disabled={isMarkingAll || unreadCount === 0}
          onClick={() => void handleMarkAllRead()}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-editorial-dark px-4 text-xs font-semibold text-white hover:bg-black disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isMarkingAll ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <CheckCheck className="h-3.5 w-3.5 text-amber-400" />
          )}
          Mark All as Read
        </button>
      </section>

      {/* Main Notification List */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-2xl border border-border bg-surface"
            />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-surface p-8 text-center shadow-xs">
          <AlertCircle className="mx-auto h-7 w-7 text-red-600" />
          <h2 className="mt-3 text-base font-semibold text-foreground">
            Unable to load notifications
          </h2>
          <p className="mt-1 text-sm text-muted">{error}</p>
          <button
            type="button"
            onClick={() => setReloadTick((prev) => prev + 1)}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover"
          >
            <RotateCcw className="h-4 w-4" />
            Retry
          </button>
        </div>
      ) : notifications.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-12 text-center shadow-xs">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-accent-orange">
            <Bell className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-base font-semibold text-foreground">
            {unreadOnly ? "No unread notifications" : "No notifications yet"}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {unreadOnly
              ? "You're all caught up on your alerts."
              : "Important leave, attendance, account, and policy updates will appear here."}
          </p>
        </div>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-xs">
          <div className="divide-y divide-border">
            {notifications.map((item) => {
              const style = getTypeStyle(item.type);
              const TypeIcon = style.icon;
              const isRowBusy = busyId === item.id;

              return (
                <article
                  key={item.id}
                  className={`flex flex-wrap items-start justify-between gap-4 px-5 py-4 transition-colors ${
                    item.isRead ? "bg-surface" : "bg-orange-50/45"
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3.5">
                    <span
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${style.iconBg}`}
                    >
                      <TypeIcon className="h-4 w-4" aria-hidden="true" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-foreground">
                          {item.title}
                        </h3>
                        {!item.isRead && (
                          <span className="h-2 w-2 rounded-full bg-primary" />
                        )}
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${style.badgeClass}`}
                        >
                          {TYPE_LABELS[item.type] ?? item.type}
                        </span>
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-muted">
                        {item.message}
                      </p>
                      <p className="mt-1.5 text-xs text-muted">
                        {formatShortDate(item.createdAt)} ·{" "}
                        {formatTime(item.createdAt)}
                        {item.readAt && (
                          <span className="ml-2 text-emerald-700">
                            · Read {formatShortDate(item.readAt)}{" "}
                            {formatTime(item.readAt)}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {!item.isRead && (
                      <button
                        type="button"
                        disabled={isRowBusy}
                        onClick={() => void handleMarkRead(item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-semibold text-foreground hover:bg-stone-50 disabled:opacity-50"
                      >
                        <Check className="h-3.5 w-3.5 text-primary" />
                        Mark read
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isRowBusy}
                      onClick={() => void handleDelete(item)}
                      className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-semibold text-muted hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="flex items-center justify-between border-t border-border px-5 py-3.5 text-xs text-muted">
            <span>
              Page {pagination.page} of {pagination.totalPages} (
              {pagination.total} alert{pagination.total === 1 ? "" : "s"})
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 font-semibold text-foreground hover:bg-stone-50 disabled:opacity-50"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 font-semibold text-foreground hover:bg-stone-50 disabled:opacity-50"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
