-- AlterEnum
ALTER TYPE "LeaveStatus" ADD VALUE IF NOT EXISTS 'CANCELLED';

-- Create temporary LeaveType table when LeaveType table does not yet exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'LeaveType'
    ) THEN
        CREATE TABLE IF NOT EXISTS "LeaveType_new" (
            "id" TEXT NOT NULL,
            "code" TEXT NOT NULL,
            "name" TEXT NOT NULL,
            "description" TEXT,
            "defaultAllocation" INTEGER NOT NULL DEFAULT 0,
            "allowNegativeBalance" BOOLEAN NOT NULL DEFAULT false,
            "isActive" BOOLEAN NOT NULL DEFAULT true,
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT "LeaveType_new_pkey" PRIMARY KEY ("id")
        );

        INSERT INTO "LeaveType_new" ("id", "code", "name", "description", "defaultAllocation", "allowNegativeBalance", "isActive", "createdAt", "updatedAt")
        SELECT v."id", v."code", v."name", v."description", v."defaultAllocation", v."allowNegativeBalance", true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
        FROM (VALUES
            ('11111111-1111-4111-8111-111111111101', 'ANNUAL', 'Annual Leave', 'Paid annual vacation and earned time off', 18, false),
            ('11111111-1111-4111-8111-111111111102', 'SICK', 'Sick Leave', 'Medical, illness, and recovery leave', 10, false),
            ('11111111-1111-4111-8111-111111111103', 'CASUAL', 'Casual Leave', 'Short-notice personal or urgent time off', 8, false),
            ('11111111-1111-4111-8111-111111111104', 'UNPAID', 'Unpaid Leave', 'Leave without pay when paid balances are exhausted', 0, true)
        ) AS v("id", "code", "name", "description", "defaultAllocation", "allowNegativeBalance")
        WHERE NOT EXISTS (
            SELECT 1 FROM "LeaveType_new" AS existing WHERE existing."code" = v."code"
        );
    END IF;
END $$;

-- Migrate LeaveRequest safely while preserving existing rows
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'LeaveRequest' AND column_name = 'leaveType'
    ) THEN
        ALTER TABLE "LeaveRequest"
            ADD COLUMN IF NOT EXISTS "leaveTypeId" TEXT,
            ADD COLUMN IF NOT EXISTS "cancelledAt" TIMESTAMP(3);

        UPDATE "LeaveRequest" AS lr
        SET "leaveTypeId" = lt."id"
        FROM "LeaveType_new" AS lt
        WHERE lt."code" = lr."leaveType"::text AND lr."leaveTypeId" IS NULL;

        ALTER TABLE "LeaveRequest" ALTER COLUMN "leaveTypeId" SET NOT NULL;
        ALTER TABLE "LeaveRequest" DROP COLUMN "leaveType";
    END IF;
END $$;

-- Rebuild LeaveBalance cleanly per leaveTypeId while preserving existing balance data
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'LeaveBalance' AND column_name = 'annualTotal'
    ) THEN
        DROP TABLE IF EXISTS "LeaveBalance_new";

        CREATE TABLE "LeaveBalance_new" (
            "id" TEXT NOT NULL,
            "userId" TEXT NOT NULL,
            "leaveTypeId" TEXT NOT NULL,
            "year" INTEGER NOT NULL,
            "allocatedDays" INTEGER NOT NULL DEFAULT 0,
            "usedDays" INTEGER NOT NULL DEFAULT 0,
            "remainingDays" INTEGER NOT NULL DEFAULT 0,
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT "LeaveBalance_new_pkey" PRIMARY KEY ("id")
        );

        INSERT INTO "LeaveBalance_new" ("id", "userId", "leaveTypeId", "year", "allocatedDays", "usedDays", "remainingDays", "createdAt", "updatedAt")
        SELECT
            md5(lb."id" || ':ANNUAL')::uuid::text,
            lb."userId",
            lt."id",
            lb."year",
            lb."annualTotal",
            lb."annualUsed",
            GREATEST(0, lb."annualTotal" - lb."annualUsed"),
            lb."createdAt",
            lb."updatedAt"
        FROM "LeaveBalance" AS lb
        JOIN "LeaveType_new" AS lt ON lt."code" = 'ANNUAL';

        INSERT INTO "LeaveBalance_new" ("id", "userId", "leaveTypeId", "year", "allocatedDays", "usedDays", "remainingDays", "createdAt", "updatedAt")
        SELECT
            md5(lb."id" || ':SICK')::uuid::text,
            lb."userId",
            lt."id",
            lb."year",
            lb."sickTotal",
            lb."sickUsed",
            GREATEST(0, lb."sickTotal" - lb."sickUsed"),
            lb."createdAt",
            lb."updatedAt"
        FROM "LeaveBalance" AS lb
        JOIN "LeaveType_new" AS lt ON lt."code" = 'SICK';

        INSERT INTO "LeaveBalance_new" ("id", "userId", "leaveTypeId", "year", "allocatedDays", "usedDays", "remainingDays", "createdAt", "updatedAt")
        SELECT
            md5(lb."id" || ':CASUAL')::uuid::text,
            lb."userId",
            lt."id",
            lb."year",
            lb."casualTotal",
            lb."casualUsed",
            GREATEST(0, lb."casualTotal" - lb."casualUsed"),
            lb."createdAt",
            lb."updatedAt"
        FROM "LeaveBalance" AS lb
        JOIN "LeaveType_new" AS lt ON lt."code" = 'CASUAL';

        DROP TABLE "LeaveBalance";
        ALTER TABLE "LeaveBalance_new" RENAME TO "LeaveBalance";
        ALTER TABLE "LeaveBalance" RENAME CONSTRAINT "LeaveBalance_new_pkey" TO "LeaveBalance_pkey";
    END IF;
END $$;

-- Drop old LeaveType enum and finalize LeaveType table
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'LeaveType' AND typtype = 'e') THEN
        DROP TYPE "LeaveType";
    END IF;

    IF EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'LeaveType_new'
    ) THEN
        ALTER TABLE "LeaveType_new" RENAME TO "LeaveType";
    END IF;

    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE table_schema = 'public' AND table_name = 'LeaveType' AND constraint_name = 'LeaveType_new_pkey'
    ) THEN
        ALTER TABLE "LeaveType" RENAME CONSTRAINT "LeaveType_new_pkey" TO "LeaveType_pkey";
    END IF;
END $$;

-- Create indexes and foreign keys matching schema.prisma
CREATE UNIQUE INDEX IF NOT EXISTS "LeaveType_code_key" ON "LeaveType"("code");
CREATE UNIQUE INDEX IF NOT EXISTS "LeaveType_name_key" ON "LeaveType"("name");
CREATE INDEX IF NOT EXISTS "LeaveType_isActive_idx" ON "LeaveType"("isActive");

CREATE INDEX IF NOT EXISTS "LeaveRequest_leaveTypeId_status_idx" ON "LeaveRequest"("leaveTypeId", "status");
DO $$
BEGIN
    ALTER TABLE "LeaveRequest"
        ADD CONSTRAINT "LeaveRequest_leaveTypeId_fkey"
        FOREIGN KEY ("leaveTypeId") REFERENCES "LeaveType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS "LeaveBalance_userId_leaveTypeId_year_key" ON "LeaveBalance"("userId", "leaveTypeId", "year");
CREATE INDEX IF NOT EXISTS "LeaveBalance_userId_year_idx" ON "LeaveBalance"("userId", "year");
CREATE INDEX IF NOT EXISTS "LeaveBalance_leaveTypeId_idx" ON "LeaveBalance"("leaveTypeId");

DO $$
BEGIN
    ALTER TABLE "LeaveBalance"
        ADD CONSTRAINT "LeaveBalance_userId_fkey"
        FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
    ALTER TABLE "LeaveBalance"
        ADD CONSTRAINT "LeaveBalance_leaveTypeId_fkey"
        FOREIGN KEY ("leaveTypeId") REFERENCES "LeaveType"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- CreateTable Notification
CREATE TABLE IF NOT EXISTS "Notification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "entityType" TEXT,
    "entityId" TEXT,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Notification_userId_isRead_createdAt_idx" ON "Notification"("userId", "isRead", "createdAt");

-- AddForeignKey
DO $$
BEGIN
    ALTER TABLE "Notification"
        ADD CONSTRAINT "Notification_userId_fkey"
        FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
