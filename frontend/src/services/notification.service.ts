import { axiosInstance } from "@/lib/axios";
import type {
  MyNotificationsData,
  NotificationRecord,
  NotificationType,
} from "@/types/hr.types";

interface ApiSuccess<T> {
  success: boolean;
  message?: string;
  data: T;
}

export interface NotificationQueryParams {
  page?: number;
  limit?: number;
  unreadOnly?: boolean;
  type?: NotificationType;
}

export async function getNotifications(
  params: NotificationQueryParams = {}
): Promise<MyNotificationsData> {
  const cleanParams: Record<string, string | number | boolean> = {};
  if (params.page) cleanParams.page = params.page;
  if (params.limit) cleanParams.limit = params.limit;
  if (params.unreadOnly !== undefined) cleanParams.unreadOnly = params.unreadOnly;
  if (params.type) cleanParams.type = params.type;

  const res = await axiosInstance.get<ApiSuccess<MyNotificationsData>>(
    "/notifications",
    { params: cleanParams }
  );
  return res.data.data;
}

export async function getUnreadNotificationCount(): Promise<number> {
  const res = await axiosInstance.get<ApiSuccess<{ unreadCount: number }>>(
    "/notifications/unread-count"
  );
  return res.data.data.unreadCount;
}

export async function markNotificationRead(
  notificationId: string
): Promise<NotificationRecord> {
  const res = await axiosInstance.patch<
    ApiSuccess<{ notification: NotificationRecord }>
  >(`/notifications/${notificationId}/read`);
  return res.data.data.notification;
}

export async function markAllNotificationsRead(): Promise<number> {
  const res = await axiosInstance.patch<ApiSuccess<{ updatedCount: number }>>(
    "/notifications/read-all"
  );
  return res.data.data?.updatedCount ?? 0;
}

export async function deleteNotification(
  notificationId: string
): Promise<void> {
  await axiosInstance.delete(`/notifications/${notificationId}`);
}
