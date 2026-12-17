"use client";

import { useEffect, useState } from "react";
import { Bell, Check, CheckCheck, Loader2 } from "lucide-react";
import { formatShortDate, formatTime } from "@/lib/format";
import {
  getMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/services/leave.service";
import type { MyNotificationsData } from "@/types/hr.types";

export function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false);
  const [data, setData] = useState<MyNotificationsData | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const result = await getMyNotifications(15);
        if (active) setData(result);
      } catch {
        // Keep header non-blocking if notifications fail temporarily
      }
    }

    void load();
    const interval = setInterval(() => {
      void load();
    }, 60_000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const handleToggle = async () => {
    const nextOpen = !isOpen;
    setIsOpen(nextOpen);
    if (nextOpen) {
      setIsLoading(true);
      try {
        const result = await getMyNotifications(15);
        setData(result);
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleMarkRead = async (id: string) => {
    await markNotificationRead(id);
    setData((prev) =>
      prev
        ? {
            unreadCount: Math.max(0, prev.unreadCount - 1),
            notifications: prev.notifications.map((item) =>
              item.id === id ? { ...item, isRead: true } : item
            ),
          }
        : prev
    );
  };

  const handleMarkAllRead = async () => {
    await markAllNotificationsRead();
    setData((prev) =>
      prev
        ? {
            unreadCount: 0,
            notifications: prev.notifications.map((item) => ({
              ...item,
              isRead: true,
            })),
          }
        : prev
    );
  };

  const unread = data?.unreadCount ?? 0;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => void handleToggle()}
        aria-label="Notifications"
        aria-expanded={isOpen}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-muted transition-colors hover:bg-stone-50 hover:text-foreground"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white">
            {unread > 9 ? "9+" : unread}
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
                {unread} unread alert(s)
              </p>
            </div>
            {unread > 0 && (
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
            {isLoading && !data ? (
              <div className="flex items-center justify-center py-8">
                <Loader2
                  className="h-5 w-5 animate-spin text-primary"
                  aria-hidden="true"
                />
              </div>
            ) : !data || data.notifications.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-muted">
                No notifications yet.
              </p>
            ) : (
              data.notifications.map((item) => (
                <div
                  key={item.id}
                  className={`px-4 py-3 text-xs ${
                    item.isRead ? "bg-surface" : "bg-orange-50/50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-foreground">
                      {item.title}
                    </p>
                    {!item.isRead && (
                      <button
                        type="button"
                        onClick={() => void handleMarkRead(item.id)}
                        title="Mark as read"
                        className="rounded p-0.5 text-primary hover:bg-orange-100"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  <p className="mt-1 leading-5 text-muted">{item.message}</p>
                  <p className="mt-1.5 text-[10px] text-muted">
                    {formatShortDate(item.createdAt)} ·{" "}
                    {formatTime(item.createdAt)}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
