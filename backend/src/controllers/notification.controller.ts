import type { Request, Response } from "express";
import { z } from "zod";
import {
  getMyNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "../services/notification.service.js";
import { AppError } from "../utils/AppError.js";

const notificationIdParamSchema = z.object({
  id: z.string().uuid("Invalid notification ID."),
});

const listQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export async function listMyNotifications(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }

  const { limit } = listQuerySchema.parse(req.query);
  const data = await getMyNotifications(req.user.id, limit);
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
  res.status(200).json({ success: true, data: { notification } });
}

export async function readAllNotifications(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }

  await markAllNotificationsAsRead(req.user.id);
  res.status(200).json({
    success: true,
    message: "All notifications marked as read.",
  });
}
