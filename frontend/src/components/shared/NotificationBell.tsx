"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Bell,
  CalendarClock,
  Check,
  CheckCheck,
  Clock3,
  Loader2,
  ShieldAlert,
  Trash2,
  UserCheck,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { extractApiErrorMessage } from "@/lib/axios";
import { formatShortDate, formatTime } from "@/lib/format";
import {
  deleteNotification,
  getNotifications,
  getUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/services/notification.service";
import type { NotificationRecord, NotificationType } from "@/types/hr.types";

function getNotificationsCenterHref(role?: string): string {
  if (role === "ADMIN") return "/admin/notifications";
  if (role === "HR") return "/hr/notifications";
  return "/employee/notifications";
}

function renderTypeBadge(type: NotificationType) {
  switch (type) {
    case "LEAVE_APPLIED":
    case "LEAVE_APPROVED":
    case "LEAVE_REJECTED":
    case "LEAVE_CANCELLED":
      return (
        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-orange-50 text-accent-orange">
          <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      );
    case "ATTENDANCE_CORRECTED":
      return (
        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-amber-50 text-amber-600">
          <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      );
    case "USER_INVITED":
    case "ACCOUNT_STATUS_CHANGED":
      return (
        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-emerald-50 text-emerald-600">
          <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      );
    default:
      return (
        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-stone-100 text-foreground">
          <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      );
  }
}

export function NotificationBell() {
  const { user } = useAuth();
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDropdownList = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await getNotifications({ page: 1, limit: 12 });
      setNotifications(res.notifications);
      setUnreadCount(res.unreadCount);
    } catch (err) {
      setError(extractApiErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function syncUnreadCount() {
      try {
        const count = await getUnreadNotificationCount();
        if (active) setUnreadCount(count);
      } catch {
        // Keep header non-blocking when background refresh fails
      }
    }

    void syncUnreadCount();

    const handleFocus = () => {
      void syncUnreadCount();
    };
    window.addEventListener("focus", handleFocus);

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void syncUnreadCount();
      }
    }, 60_000);

    return () => {
      active = false;
      window.removeEventListener("focus", handleFocus);
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [isOpen]);

  const handleToggle = () => {
    const nextOpen = !isOpen;
    setIsOpen(nextOpen);
    if (nextOpen) {
      void loadDropdownList();
    }
  };

  const handleMarkRead = async (id: string) => {
    try {
      const updated = await markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((item) => (item.id === id ? updated : item))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      setError(extractApiErrorMessage(err));
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      const nowIso = new Date().toISOString();
      setNotifications((prev) =>
        prev.map((item) => ({
          ...item,
          isRead: true,
          readAt: item.readAt ?? nowIso,
        }))
      );
      setUnreadCount(0);
    } catch (err) {
      setError(extractApiErrorMessage(err));
    }
  };

  const handleDelete = async (item: NotificationRecord) => {
    try {
      await deleteNotification(item.id);
      setNotifications((prev) => prev.filter((n) => n.id !== item.id));
      if (!item.isRead) {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    } catch (err) {
      setError(extractApiErrorMessage(err));
    }
  };

  const centerHref = getNotificationsCenterHref(user?.role);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-label="Notifications"
        aria-expanded={isOpen}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-muted transition-colors hover:bg-stone-50 hover:text-foreground"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-border bg-surface shadow-xl sm:w-96">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <div>
              <p className="text-xs font-semibold text-foreground">
                Notifications
              </p>
              <p className="text-[11px] text-muted">
                {unreadCount} unread alert(s)
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void handleMarkAllRead()}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:text-primary-hover"
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-border">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2
                  className="h-5 w-5 animate-spin text-primary"
                  aria-hidden="true"
                />
              </div>
            ) : error ? (
              <div className="flex items-start gap-2 px-4 py-4 text-xs text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            ) : notifications.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-muted">
                No notifications yet. You&apos;re all caught up!
              </p>
            ) : (
              notifications.map((item) => (
                <div
                  key={item.id}
                  className={`px-4 py-3 text-xs transition-colors ${
                    item.isRead ? "bg-surface" : "bg-orange-50/50"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {renderTypeBadge(item.type)}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-foreground">
                          {item.title}
                        </p>
                        <div className="flex shrink-0 items-center gap-1">
                          {!item.isRead && (
                            <button
                              type="button"
                              onClick={() => void handleMarkRead(item.id)}
                              title="Mark as read"
                              className="rounded p-1 text-primary hover:bg-orange-100"
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleDelete(item)}
                            title="Delete notification"
                            className="rounded p-1 text-muted hover:bg-stone-100 hover:text-red-600"
                          >
                            <Trash2 className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                      <p className="mt-1 leading-5 text-muted">{item.message}</p>
                      <p className="mt-1.5 text-[10px] text-muted">
                        {formatShortDate(item.createdAt)} ·{" "}
                        {formatTime(item.createdAt)}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="border-t border-border bg-background px-4 py-2.5 text-center">
            <Link
              href={centerHref}
              onClick={() => setIsOpen(false)}
              className="text-xs font-semibold text-primary hover:text-primary-hover"
            >
              View all notifications →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
