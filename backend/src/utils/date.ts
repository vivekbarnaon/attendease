import { env } from "../config/env.js";
import { AttendanceStatus } from "../generated/prisma/enums.js";

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const DEFAULT_HALF_DAY_THRESHOLD_MINUTES = 240;

export interface AttendancePolicyConfig {
  timezone: string;
  workStartTime: string | null;
  workEndTime: string | null;
  gracePeriodMinutes: number;
  expectedDailyMinutes?: number | null;
  minFullDayMinutes: number | null;
  minHalfDayMinutes: number;
  breakMinutes: number;
  weeklyWorkingDays?: number[];
  allowOvernightShifts?: boolean;
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

export function getDateOnlyInTimezone(
  date: Date,
  timeZone: string = env.COMPANY_TIMEZONE
): Date {
  const safeTz = isValidTimeZone(timeZone) ? timeZone : "UTC";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: safeTz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = Number(parts.find((p) => p.type === "year")?.value);
  const month = Number(parts.find((p) => p.type === "month")?.value);
  const day = Number(parts.find((p) => p.type === "day")?.value);

  return new Date(Date.UTC(year, month - 1, day));
}

export function getMinutesOfDayInTimezone(
  date: Date,
  timeZone: string = env.COMPANY_TIMEZONE
): number {
  const safeTz = isValidTimeZone(timeZone) ? timeZone : "UTC";
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: safeTz,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const rawHour = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? 0);

  return hour * 60 + minute;
}

export function parseTimeStringToMinutes(hhmm: string): number {
  const [hours, minutes] = hhmm.split(":").map(Number);
  return hours * 60 + minutes;
}

export function getTodayDateOnly(
  timeZone: string = env.COMPANY_TIMEZONE
): Date {
  return getDateOnlyInTimezone(new Date(), timeZone);
}

export function parseDateOnly(dateString: string): Date {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function formatDateOnlyIso(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDaysUtc(date: Date, days: number): Date {
  return new Date(date.getTime() + days * MS_PER_DAY);
}

export function countInclusiveDays(startDate: Date, endDate: Date): number {
  return Math.round((endDate.getTime() - startDate.getTime()) / MS_PER_DAY) + 1;
}

/**
 * Returns ISO weekday number: 1 (Monday) .. 7 (Sunday) for a UTC date-only Date.
 */
export function getIsoWeekdayUtc(date: Date): number {
  const day = date.getUTCDay();
  return day === 0 ? 7 : day;
}

export function getStartOfWeekMondayUtc(date: Date): Date {
  const isoDay = getIsoWeekdayUtc(date);
  return addDaysUtc(date, -(isoDay - 1));
}

export function calculateWorkingMinutes(
  checkIn: Date,
  checkOut: Date,
  breakMinutes = 0
): number {
  const rawMinutes = Math.max(
    0,
    Math.round((checkOut.getTime() - checkIn.getTime()) / 60_000)
  );
  if (breakMinutes > 0) {
    return Math.max(0, rawMinutes - breakMinutes);
  }
  return rawMinutes;
}

export function determineCheckInStatus(
  checkIn: Date,
  policy: Pick<
    AttendancePolicyConfig,
    "timezone" | "workStartTime" | "gracePeriodMinutes"
  >
): AttendanceStatus {
  // When official workStartTime is not configured, do not invent a late cutoff.
  if (!policy.workStartTime) {
    return "PRESENT";
  }

  const arrivalMinutes = getMinutesOfDayInTimezone(checkIn, policy.timezone);
  const startMinutes = parseTimeStringToMinutes(policy.workStartTime);
  const graceCutoff = startMinutes + policy.gracePeriodMinutes;

  return arrivalMinutes > graceCutoff ? "LATE" : "PRESENT";
}

export function determineAttendanceStatus(
  workingMinutes: number,
  options?: {
    initialStatus?: AttendanceStatus;
    policy?: Partial<AttendancePolicyConfig>;
  }
): AttendanceStatus {
  const minHalfDay =
    options?.policy?.minHalfDayMinutes ?? DEFAULT_HALF_DAY_THRESHOLD_MINUTES;
  const minFullDay = options?.policy?.minFullDayMinutes ?? null;

  // If thresholds are explicitly cleared (0 half-day & null full-day), mark PENDING.
  if (minHalfDay <= 0 && minFullDay === null) {
    return "PENDING";
  }

  if (workingMinutes < minHalfDay) {
    return "HALF_DAY";
  }

  if (minFullDay !== null && workingMinutes < minFullDay) {
    return "HALF_DAY";
  }

  if (options?.initialStatus === "LATE") {
    return "LATE";
  }

  return "PRESENT";
}
