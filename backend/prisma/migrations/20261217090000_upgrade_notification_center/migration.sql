-- CreateEnum NotificationType safely
DO $$
BEGIN
    CREATE TYPE "NotificationType" AS ENUM (
        'USER_INVITED',
        'ACCOUNT_STATUS_CHANGED',
        'LEAVE_APPLIED',
        'LEAVE_APPROVED',
        'LEAVE_REJECTED',
        'LEAVE_CANCELLED',
        'ATTENDANCE_CORRECTED',
        'ADMIN_POLICY_UPDATED'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AlterTable Notification preserving all existing notification records
ALTER TABLE "Notification"
    ADD COLUMN IF NOT EXISTS "metadata" JSONB,
    ADD COLUMN IF NOT EXISTS "readAt" TIMESTAMP(3),
    ADD COLUMN IF NOT EXISTS "eventKey" TEXT;

-- Safely convert Notification.type from TEXT to NotificationType enum if still TEXT
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'Notification'
          AND column_name = 'type'
          AND data_type = 'text'
    ) THEN
        ALTER TABLE "Notification"
            ALTER COLUMN "type" TYPE "NotificationType"
            USING (
                CASE
                    WHEN "type" IN (
                        'USER_INVITED',
                        'ACCOUNT_STATUS_CHANGED',
                        'LEAVE_APPLIED',
                        'LEAVE_APPROVED',
                        'LEAVE_REJECTED',
                        'LEAVE_CANCELLED',
                        'ATTENDANCE_CORRECTED',
                        'ADMIN_POLICY_UPDATED'
                    ) THEN "type"::"NotificationType"
                    ELSE 'ADMIN_POLICY_UPDATED'::"NotificationType"
                END
            );
    END IF;
END $$;

-- Backfill readAt for existing read notifications
UPDATE "Notification"
SET "readAt" = COALESCE("readAt", "createdAt")
WHERE "isRead" = true AND "readAt" IS NULL;

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Notification_userId_eventKey_key" ON "Notification"("userId", "eventKey");
CREATE INDEX IF NOT EXISTS "Notification_userId_createdAt_idx" ON "Notification"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "Notification_userId_readAt_idx" ON "Notification"("userId", "readAt");
