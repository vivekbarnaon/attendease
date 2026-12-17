import { prisma } from "../config/prisma.js";
import type { Prisma } from "../generated/prisma/client.js";
import type { NotificationType } from "../generated/prisma/enums.js";
import { AppError } from "../utils/AppError.js";
import {
  invalidateUnreadNotificationsCache,
  unreadNotificationsCache,
} from "../utils/appCaches.js";

type DbClient = Prisma.TransactionClient | typeof prisma;

export interface CreateNotificationInput {
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  entityType?: string;
  entityId?: string;
  metadata?: Prisma.InputJsonValue;
  eventKey?: string;
}

export async function createNotifications(
  db: DbClient,
  items: CreateNotificationInput[]
): Promise<void> {
  if (items.length === 0) return;

  await db.notification.createMany({
    data: items.map((item) => ({
      userId: item.userId,
      title: item.title,
      message: item.message,
      type: item.type,
      entityType: item.entityType ?? null,
      entityId: item.entityId ?? null,
      metadata: item.metadata ?? undefined,
      eventKey: item.eventKey ?? null,
    })),
    skipDuplicates: true,
  });

  const uniqueUserIds = new Set(items.map((item) => item.userId));
  for (const userId of uniqueUserIds) {
    invalidateUnreadNotificationsCache(userId);
  }
}

export interface ListNotificationsOptions {
  page: number;
  limit: number;
  unreadOnly?: boolean;
  type?: NotificationType;
}

export async function getMyNotifications(
  userId: string,
  options: ListNotificationsOptions
) {
  const skip = (options.page - 1) * options.limit;

  const where: Prisma.NotificationWhereInput = {
    userId,
    ...(options.unreadOnly ? { isRead: false } : {}),
    ...(options.type ? { type: options.type } : {}),
  };

  const [notifications, total, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: options.limit,
    }),
    prisma.notification.count({ where }),
    prisma.notification.count({
      where: { userId, isRead: false },
    }),
  ]);

  return {
    unreadCount,
    notifications,
    pagination: {
      total,
      page: options.page,
      limit: options.limit,
      totalPages: Math.ceil(total / options.limit) || 1,
    },
  };
}

export async function getUnreadNotificationCount(userId: string) {
  const cached = unreadNotificationsCache.get(userId);
  if (cached) {
    return cached;
  }

  const unreadCount = await prisma.notification.count({
    where: { userId, isRead: false },
  });

  const result = { unreadCount };
  unreadNotificationsCache.set(userId, result);
  return result;
}

export async function markNotificationAsRead(
  userId: string,
  notificationId: string
) {
  const existing = await prisma.notification.findUnique({
    where: { id: notificationId },
  });

  if (!existing) {
    throw new AppError("Notification not found.", 404);
  }

  if (existing.userId !== userId) {
    throw new AppError("You can only update your own notifications.", 403);
  }

  if (existing.isRead && existing.readAt) {
    return existing;
  }

  const updated = await prisma.notification.update({
    where: { id: notificationId },
    data: {
      isRead: true,
      readAt: existing.readAt ?? new Date(),
    },
  });

  invalidateUnreadNotificationsCache(userId);
  return updated;
}

export async function markAllNotificationsAsRead(userId: string) {
  const now = new Date();
  const result = await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: {
      isRead: true,
      readAt: now,
    },
  });

  invalidateUnreadNotificationsCache(userId);
  return { updatedCount: result.count };
}

export async function deleteUserNotification(
  userId: string,
  notificationId: string
) {
  const existing = await prisma.notification.findUnique({
    where: { id: notificationId },
    select: { id: true, userId: true },
  });

  if (!existing) {
    throw new AppError("Notification not found.", 404);
  }

  if (existing.userId !== userId) {
    throw new AppError("You can only delete your own notifications.", 403);
  }

  await prisma.notification.delete({
    where: { id: notificationId },
  });

  invalidateUnreadNotificationsCache(userId);
}
