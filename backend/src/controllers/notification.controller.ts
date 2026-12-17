import type { Request, Response } from "express";
import { z } from "zod";
import {
  deleteUserNotification,
  getMyNotifications,
  getUnreadNotificationCount,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "../services/notification.service.js";
import { AppError } from "../utils/AppError.js";

const NOTIFICATION_TYPES = [
  "USER_INVITED",
  "ACCOUNT_STATUS_CHANGED",
  "LEAVE_APPLIED",
  "LEAVE_APPROVED",
  "LEAVE_REJECTED",
  "LEAVE_CANCELLED",
  "ATTENDANCE_CORRECTED",
  "ADMIN_POLICY_UPDATED",
] as const;

const notificationIdParamSchema = z.object({
  id: z.string().uuid("Invalid notification ID format."),
});

const listQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  unreadOnly: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
  type: z.enum(NOTIFICATION_TYPES).optional(),
});

export async function listMyNotifications(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }

  const query = listQuerySchema.parse(req.query);
  const data = await getMyNotifications(req.user.id, {
    page: query.page,
    limit: query.limit,
    unreadOnly: query.unreadOnly,
    type: query.type,
  });

  res.status(200).json({ success: true, data });
}

export async function getMyUnreadCount(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }

  const data = await getUnreadNotificationCount(req.user.id);
  res.status(200).json({ success: true, data });
}

export async function readNotification(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }

  const { id } = notificationIdParamSchema.parse(req.params);
  const notification = await markNotificationAsRead(req.user.id, id);
  res.status(200).json({
    success: true,
    message: "Notification marked as read.",
    data: { notification },
  });
}

export async function readAllNotifications(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }

  const result = await markAllNotificationsAsRead(req.user.id);
  res.status(200).json({
    success: true,
    message: "All notifications marked as read.",
    data: result,
  });
}

export async function removeNotification(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }

  const { id } = notificationIdParamSchema.parse(req.params);
  await deleteUserNotification(req.user.id, id);
  res.status(200).json({
    success: true,
    message: "Notification deleted successfully.",
  });
}
