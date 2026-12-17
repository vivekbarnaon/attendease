import { TtlCache } from "./memoryCache.js";

export const adminOverviewCache = new TtlCache<unknown>(
  20_000,
  5,
  "admin_overview"
);

export const hrDashboardCache = new TtlCache<unknown>(
  20_000,
  20,
  "hr_dashboard"
);

export const employeeDashboardCache = new TtlCache<unknown>(
  20_000,
  500,
  "employee_dashboard"
);

export const unreadNotificationsCache = new TtlCache<{ unreadCount: number }>(
  15_000,
  1000,
  "unread_notifications"
);

export function invalidateAdminOverviewCache(): void {
  adminOverviewCache.clear();
}

export function invalidateHrDashboardCache(): void {
  hrDashboardCache.clear();
}

export function invalidateEmployeeDashboardCache(userId?: string): void {
  if (userId) {
    employeeDashboardCache.delete(userId);
    return;
  }
  employeeDashboardCache.clear();
}

export function invalidateUnreadNotificationsCache(userId?: string): void {
  if (userId) {
    unreadNotificationsCache.delete(userId);
    return;
  }
  unreadNotificationsCache.clear();
}
