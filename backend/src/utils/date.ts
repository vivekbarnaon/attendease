import { AttendanceStatus } from "../generated/prisma/enums.js";

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const HALF_DAY_THRESHOLD_MINUTES = 240;

export function getTodayDateOnly(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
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

export function calculateWorkingMinutes(checkIn: Date, checkOut: Date): number {
  return Math.max(0, Math.round((checkOut.getTime() - checkIn.getTime()) / 60_000));
}

export function determineAttendanceStatus(
  workingMinutes: number
): AttendanceStatus {
  return workingMinutes < HALF_DAY_THRESHOLD_MINUTES ? "HALF_DAY" : "PRESENT";
}
