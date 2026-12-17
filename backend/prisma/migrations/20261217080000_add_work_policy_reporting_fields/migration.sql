-- Add configurable expected daily minutes, weekly working days, and overnight shift toggle
ALTER TABLE "AttendancePolicy"
  ADD COLUMN IF NOT EXISTS "expectedDailyMinutes" INTEGER,
  ADD COLUMN IF NOT EXISTS "weeklyWorkingDays" INTEGER[] NOT NULL DEFAULT ARRAY[]::INTEGER[],
  ADD COLUMN IF NOT EXISTS "allowOvernightShifts" BOOLEAN NOT NULL DEFAULT false;
