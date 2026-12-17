import { prisma } from "../config/prisma.js";
import type { Prisma } from "../generated/prisma/client.js";
import { AppError } from "../utils/AppError.js";

type DbClient = Prisma.TransactionClient | typeof prisma;

export interface CreateNotificationInput {
  userId: string;
  title: string;
  message: string;
  type: string;
  entityType?: string;
  entityId?: string;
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
    })),
  });
}

export async function getMyNotifications(userId: string, limit = 20) {
  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: limit,
    }),
    prisma.notification.count({
      where: { userId, isRead: false },
    }),
  ]);

  return {
    unreadCount,
    notifications,
  };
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

  return prisma.notification.update({
    where: { id: notificationId },
    data: { isRead: true },
  });
}

export async function markAllNotificationsAsRead(userId: string) {
  await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });
}
