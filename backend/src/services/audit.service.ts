import { prisma } from "../config/prisma.js";
import type { Prisma } from "../generated/prisma/client.js";

type DbClient = Prisma.TransactionClient | typeof prisma;

export interface RecordAuditLogInput {
  actorId?: string | null;
  targetUserId?: string | null;
  entityType: string;
  entityId?: string | null;
  action: string;
  metadata?: Prisma.InputJsonValue;
}

export async function recordAuditLog(
  db: DbClient,
  input: RecordAuditLogInput
): Promise<void> {
  await db.auditLog.create({
    data: {
      actorId: input.actorId ?? null,
      targetUserId: input.targetUserId ?? null,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      action: input.action,
      metadata: input.metadata ?? undefined,
    },
  });
}
