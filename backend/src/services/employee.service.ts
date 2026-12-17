import { prisma } from "../config/prisma.js";
import {
  invalidateAuthUserCache,
  safeUserSelect,
} from "../middleware/authenticate.js";
import { AppError } from "../utils/AppError.js";
import {
  employeeDashboardCache,
  invalidateEmployeeDashboardCache,
} from "../utils/appCaches.js";
import { getOrCreateAttendancePolicy } from "./attendance.service.js";
import { ensureUserYearBalances } from "./leave.service.js";
import {
  addDaysUtc,
  formatDateOnlyIso,
  getDateOnlyInTimezone,
} from "../utils/date.js";
import type { UpdateEmployeeProfileInput } from "../validators/employee.validator.js";

const WORKING_HOURS_POLICY_NOTE =
  "Calculated from server-recorded Check-In to Check-Out timestamps (company break deductions not configured).";

function getMonthRange(today: Date) {
  const year = today.getUTCFullYear();
  const month = today.getUTCMonth();
  const startOfMonth = new Date(Date.UTC(year, month, 1));
  const startOfNextMonth = new Date(Date.UTC(year, month + 1, 1));
  return { year, startOfMonth, startOfNextMonth };
}

function getStartOfCurrentWeekMonday(today: Date): Date {
  const day = today.getUTCDay(); // 0=Sun, 1=Mon, ...
  const diffToMonday = day === 0 ? -6 : 1 - day;
  return addDaysUtc(today, diffToMonday);
}

function isWeekday(date: Date): boolean {
  const day = date.getUTCDay();
  return day !== 0 && day !== 6;
}

export async function getEmployeeDashboard(userId: string) {
  const cached = employeeDashboardCache.get(userId);
  if (cached) {
    return cached as Awaited<ReturnType<typeof loadEmployeeDashboard>>;
  }

  const data = await loadEmployeeDashboard(userId);
  employeeDashboardCache.set(userId, data);
  return data;
}

async function loadEmployeeDashboard(userId: string) {
  const policy = await getOrCreateAttendancePolicy();
  const today = getDateOnlyInTimezone(new Date(), policy.timezone);
  const { year, startOfMonth, startOfNextMonth } = getMonthRange(today);

  const [
    userRow,
    todayAttendance,
    monthAttendance,
    monthApprovedLeaves,
    leaveBalance,
    recentAttendance,
    recentLeaves,
  ] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { createdAt: true },
    }),
    prisma.attendance.findUnique({
      where: {
        userId_date: {
          userId,
          date: today,
        },
      },
    }),
    prisma.attendance.findMany({
      where: {
        userId,
        date: { gte: startOfMonth, lt: startOfNextMonth },
      },
      orderBy: { date: "asc" },
    }),
    prisma.leaveRequest.findMany({
      where: {
        userId,
        status: "APPROVED",
        startDate: { lte: today },
        endDate: { gte: startOfMonth },
      },
      select: {
        startDate: true,
        endDate: true,
      },
    }),
    ensureUserYearBalances(prisma, userId, year),
    prisma.attendance.findMany({
      where: { userId },
      orderBy: { date: "desc" },
      take: 5,
    }),
    prisma.leaveRequest.findMany({
      where: { userId },
      include: {
        leaveType: {
          select: { id: true, code: true, name: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  if (!userRow) {
    throw new AppError("Employee account not found.", 404);
  }

  const presentSet = new Set<string>();
  let totalWorkingMinutesThisMonth = 0;

  for (const row of monthAttendance) {
    totalWorkingMinutesThisMonth += row.workingMinutes;
    if (
      row.status === "PRESENT" ||
      row.status === "HALF_DAY" ||
      row.status === "LATE"
    ) {
      presentSet.add(formatDateOnlyIso(row.date));
    }
  }

  const createdDateOnly = new Date(
    Date.UTC(
      userRow.createdAt.getUTCFullYear(),
      userRow.createdAt.getUTCMonth(),
      userRow.createdAt.getUTCDate()
    )
  );
  const trackingStart =
    createdDateOnly > startOfMonth ? createdDateOnly : startOfMonth;

  let absentDays = 0;
  for (
    let cursor = trackingStart;
    cursor <= today;
    cursor = addDaysUtc(cursor, 1)
  ) {
    if (!isWeekday(cursor)) continue;
    const iso = formatDateOnlyIso(cursor);
    if (presentSet.has(iso)) continue;

    const coveredByLeave = monthApprovedLeaves.some(
      (leave) => leave.startDate <= cursor && leave.endDate >= cursor
    );
    if (coveredByLeave) continue;

    // Do not count today as absent if the workday is still in progress
    if (iso === formatDateOnlyIso(today)) continue;

    absentDays += 1;
  }

  const remainingLeaveBalance = leaveBalance.reduce((sum, item) => {
    if (item.leaveType.allowNegativeBalance) return sum;
    return sum + Math.max(0, item.remainingDays);
  }, 0);

  const monthlyTrend = monthAttendance.map((row) => ({
    date: formatDateOnlyIso(row.date),
    workingMinutes: row.workingMinutes,
    status: row.status,
  }));

  return {
    todayDate: formatDateOnlyIso(today),
    todayAttendance,
    stats: {
      todayStatus: todayAttendance?.status ?? null,
      totalWorkingMinutesThisMonth,
      presentDays: presentSet.size,
      absentDays,
      remainingLeaveBalance,
    },
    recentAttendance,
    recentLeaves,
    monthlyTrend,
  };
}

export async function getEmployeeWorkingHours(userId: string) {
  const policy = await getOrCreateAttendancePolicy();
  const today = getDateOnlyInTimezone(new Date(), policy.timezone);
  const startOfWeek = getStartOfCurrentWeekMonday(today);
  const { startOfMonth, startOfNextMonth } = getMonthRange(today);

  const [todayRecord, weekAgg, monthAgg, totalAgg, completedCount, dailyRecords] =
    await Promise.all([
      prisma.attendance.findUnique({
        where: {
          userId_date: {
            userId,
            date: today,
          },
        },
        select: {
          workingMinutes: true,
          checkIn: true,
          checkOut: true,
          status: true,
        },
      }),
      prisma.attendance.aggregate({
        where: {
          userId,
          date: { gte: startOfWeek, lte: today },
        },
        _sum: { workingMinutes: true },
      }),
      prisma.attendance.aggregate({
        where: {
          userId,
          date: { gte: startOfMonth, lt: startOfNextMonth },
        },
        _sum: { workingMinutes: true },
      }),
      prisma.attendance.aggregate({
        where: { userId },
        _sum: { workingMinutes: true },
      }),
      prisma.attendance.count({
        where: {
          userId,
          checkOut: { not: null },
        },
      }),
      prisma.attendance.findMany({
        where: { userId },
        orderBy: { date: "desc" },
        take: 30,
      }),
    ]);

  const totalMinutes = totalAgg._sum.workingMinutes ?? 0;

  return {
    summary: {
      todayMinutes: todayRecord?.workingMinutes ?? 0,
      weekMinutes: weekAgg._sum.workingMinutes ?? 0,
      monthMinutes: monthAgg._sum.workingMinutes ?? 0,
      totalMinutes,
      completedDays: completedCount,
      averageMinutesPerDay:
        completedCount > 0 ? Math.round(totalMinutes / completedCount) : 0,
    },
    policyNote:
      policy.breakMinutes > 0
        ? `Calculated from server-recorded Check-In to Check-Out timestamps (${policy.breakMinutes}m break policy deducted, timezone: ${policy.timezone}).`
        : `${WORKING_HOURS_POLICY_NOTE} (Timezone: ${policy.timezone})`,
    dailyRecords,
  };
}

export async function updateEmployeeProfile(
  userId: string,
  input: UpdateEmployeeProfileInput
) {
  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: {
      name: input.name,
    },
    select: safeUserSelect,
  });

  invalidateAuthUserCache(userId);
  invalidateEmployeeDashboardCache(userId);

  return updatedUser;
}
