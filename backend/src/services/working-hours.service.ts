import { prisma } from "../config/prisma.js";
import type { Role } from "../generated/prisma/enums.js";
import type { AttendancePolicy, Prisma } from "../generated/prisma/client.js";
import { AppError } from "../utils/AppError.js";
import { getOrCreateAttendancePolicy } from "./attendance.service.js";
import {
  addDaysUtc,
  calculateWorkingMinutes,
  formatDateOnlyIso,
  getDateOnlyInTimezone,
  getIsoWeekdayUtc,
  getStartOfWeekMondayUtc,
  parseDateOnly,
} from "../utils/date.js";
import type {
  PersonalDailyQueryInput,
  PersonalMonthlyQueryInput,
  PersonalWeeklyQueryInput,
  WorkforceWorkingHoursQueryInput,
} from "../validators/working-hours.validator.js";

export type SessionState =
  | "COMPLETED"
  | "ACTIVE"
  | "INCOMPLETE"
  | "ON_LEAVE"
  | "NOT_RECORDED";

export interface PolicySummary {
  timezone: string;
  workStartTime: string | null;
  workEndTime: string | null;
  gracePeriodMinutes: number;
  expectedDailyMinutes: number | null;
  minFullDayMinutes: number | null;
  minHalfDayMinutes: number;
  breakMinutes: number;
  weeklyWorkingDays: number[];
  allowOvernightShifts: boolean;
  isWorkScheduleConfigured: boolean;
  isExpectedHoursConfigured: boolean;
  isWeeklyDaysConfigured: boolean;
  policyNotes: string[];
}

export function buildPolicySummary(policy: AttendancePolicy): PolicySummary {
  const isWorkScheduleConfigured = Boolean(
    policy.workStartTime && policy.workEndTime
  );
  const isExpectedHoursConfigured = policy.expectedDailyMinutes !== null;
  const isWeeklyDaysConfigured = policy.weeklyWorkingDays.length > 0;

  const policyNotes: string[] = [];
  if (policy.breakMinutes > 0) {
    policyNotes.push(
      `Net working minutes deduct ${policy.breakMinutes}m break policy (${policy.timezone}).`
    );
  } else {
    policyNotes.push(
      `Calculated from server Check-In to Check-Out (0m break deduction configured, timezone: ${policy.timezone}).`
    );
  }
  if (!isExpectedHoursConfigured) {
    policyNotes.push(
      "Expected daily working minutes are not configured; target variance metrics are unavailable."
    );
  }
  if (!isWeeklyDaysConfigured) {
    policyNotes.push(
      "Weekly working days are not configured; policy-based absent day counts and weekly target hours are unavailable."
    );
  }
  if (!isWorkScheduleConfigured) {
    policyNotes.push(
      "Official shift start/end schedule is not fully configured."
    );
  }

  return {
    timezone: policy.timezone,
    workStartTime: policy.workStartTime,
    workEndTime: policy.workEndTime,
    gracePeriodMinutes: policy.gracePeriodMinutes,
    expectedDailyMinutes: policy.expectedDailyMinutes,
    minFullDayMinutes: policy.minFullDayMinutes,
    minHalfDayMinutes: policy.minHalfDayMinutes,
    breakMinutes: policy.breakMinutes,
    weeklyWorkingDays: policy.weeklyWorkingDays,
    allowOvernightShifts: policy.allowOvernightShifts,
    isWorkScheduleConfigured,
    isExpectedHoursConfigured,
    isWeeklyDaysConfigured,
    policyNotes,
  };
}

export function classifyAttendanceSession(
  record: {
    date: Date;
    checkIn: Date | null;
    checkOut: Date | null;
    workingMinutes: number;
    status: string;
  } | null,
  todayDateOnly: Date,
  now: Date,
  breakMinutes: number
): {
  sessionState: SessionState;
  isCompleted: boolean;
  completedMinutes: number;
  liveElapsedMinutes: number | null;
} {
  if (!record) {
    return {
      sessionState: "NOT_RECORDED",
      isCompleted: false,
      completedMinutes: 0,
      liveElapsedMinutes: null,
    };
  }

  if (record.status === "ON_LEAVE") {
    return {
      sessionState: "ON_LEAVE",
      isCompleted: false,
      completedMinutes: 0,
      liveElapsedMinutes: null,
    };
  }

  if (record.checkIn && record.checkOut) {
    return {
      sessionState: "COMPLETED",
      isCompleted: true,
      completedMinutes: record.workingMinutes,
      liveElapsedMinutes: null,
    };
  }

  if (record.checkIn && !record.checkOut) {
    const isToday = record.date.getTime() === todayDateOnly.getTime();
    return {
      sessionState: isToday ? "ACTIVE" : "INCOMPLETE",
      isCompleted: false,
      completedMinutes: 0,
      liveElapsedMinutes: isToday
        ? calculateWorkingMinutes(record.checkIn, now, breakMinutes)
        : null,
    };
  }

  return {
    sessionState: "NOT_RECORDED",
    isCompleted: false,
    completedMinutes: 0,
    liveElapsedMinutes: null,
  };
}

export function resolveDateWindow(
  input: {
    startDate?: string;
    endDate?: string;
    month?: string;
  },
  today: Date
): { startDate: Date; endDate: Date; label: string } {
  if (input.startDate || input.endDate) {
    const endDate = input.endDate ? parseDateOnly(input.endDate) : today;
    const startDate = input.startDate
      ? parseDateOnly(input.startDate)
      : new Date(Date.UTC(endDate.getUTCFullYear(), endDate.getUTCMonth(), 1));

    if (endDate < startDate) {
      throw new AppError("End date cannot be earlier than start date.", 400);
    }

    return {
      startDate,
      endDate,
      label: `${formatDateOnlyIso(startDate)} to ${formatDateOnlyIso(endDate)}`,
    };
  }

  if (input.month) {
    const [year, month] = input.month.split("-").map(Number);
    const startDate = new Date(Date.UTC(year, month - 1, 1));
    const endDate = new Date(Date.UTC(year, month, 0));
    return {
      startDate,
      endDate,
      label: input.month,
    };
  }

  const startDate = new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1)
  );
  const endDate = today;
  return {
    startDate,
    endDate,
    label: `${today.getUTCFullYear()}-${String(today.getUTCMonth() + 1).padStart(2, "0")}`,
  };
}

export function computeConfiguredAbsentDays(params: {
  startDate: Date;
  endDate: Date;
  today: Date;
  userCreatedAt: Date;
  weeklyWorkingDays: number[];
  attendedDates: Set<string>;
  approvedLeaves: Array<{ startDate: Date; endDate: Date }>;
}): number | null {
  if (params.weeklyWorkingDays.length === 0) {
    return null;
  }

  const allowedSet = new Set(params.weeklyWorkingDays);
  const createdDateOnly = new Date(
    Date.UTC(
      params.userCreatedAt.getUTCFullYear(),
      params.userCreatedAt.getUTCMonth(),
      params.userCreatedAt.getUTCDate()
    )
  );

  const cursorStart =
    createdDateOnly > params.startDate ? createdDateOnly : params.startDate;
  const effectiveEnd =
    params.endDate < params.today ? params.endDate : params.today;
  const todayIso = formatDateOnlyIso(params.today);

  let absentDays = 0;
  for (
    let cursor = cursorStart;
    cursor <= effectiveEnd;
    cursor = addDaysUtc(cursor, 1)
  ) {
    const iso = formatDateOnlyIso(cursor);
    if (iso === todayIso) continue;
    if (!allowedSet.has(getIsoWeekdayUtc(cursor))) continue;
    if (params.attendedDates.has(iso)) continue;

    const onApprovedLeave = params.approvedLeaves.some(
      (leave) => leave.startDate <= cursor && leave.endDate >= cursor
    );
    if (onApprovedLeave) continue;

    absentDays += 1;
  }

  return absentDays;
}

export async function getPersonalDailyWorkingHours(
  userId: string,
  query: PersonalDailyQueryInput
) {
  const policy = await getOrCreateAttendancePolicy();
  const now = new Date();
  const today = getDateOnlyInTimezone(now, policy.timezone);
  const targetDate = query.date ? parseDateOnly(query.date) : today;

  const [record, approvedLeave] = await Promise.all([
    prisma.attendance.findUnique({
      where: {
        userId_date: {
          userId,
          date: targetDate,
        },
      },
    }),
    prisma.leaveRequest.findFirst({
      where: {
        userId,
        status: "APPROVED",
        startDate: { lte: targetDate },
        endDate: { gte: targetDate },
      },
      select: { id: true },
    }),
  ]);

  const session = classifyAttendanceSession(
    record,
    today,
    now,
    policy.breakMinutes
  );

  const policySummary = buildPolicySummary(policy);
  const effectiveMinutesForVariance = session.isCompleted
    ? session.completedMinutes
    : null;

  return {
    date: formatDateOnlyIso(targetDate),
    isToday: targetDate.getTime() === today.getTime(),
    attendance: record,
    status: record?.status ?? (approvedLeave ? "ON_LEAVE" : null),
    checkIn: record?.checkIn ?? null,
    checkOut: record?.checkOut ?? null,
    completedWorkingMinutes: session.completedMinutes,
    liveElapsedMinutes: session.liveElapsedMinutes,
    sessionState: approvedLeave && !record ? "ON_LEAVE" : session.sessionState,
    isCompleted: session.isCompleted,
    breakMinutesApplied: session.isCompleted ? policy.breakMinutes : 0,
    expectedDailyMinutes: policySummary.expectedDailyMinutes,
    varianceMinutes:
      policySummary.expectedDailyMinutes !== null &&
      effectiveMinutesForVariance !== null
        ? effectiveMinutesForVariance - policySummary.expectedDailyMinutes
        : null,
    policySummary,
  };
}

export async function getPersonalWeeklyWorkingHours(
  userId: string,
  query: PersonalWeeklyQueryInput
) {
  const policy = await getOrCreateAttendancePolicy();
  const now = new Date();
  const today = getDateOnlyInTimezone(now, policy.timezone);
  const weekStart = query.weekStart
    ? getStartOfWeekMondayUtc(parseDateOnly(query.weekStart))
    : getStartOfWeekMondayUtc(today);
  const weekEnd = addDaysUtc(weekStart, 6);

  const records = await prisma.attendance.findMany({
    where: {
      userId,
      date: { gte: weekStart, lte: weekEnd },
    },
    orderBy: { date: "asc" },
  });

  const recordMap = new Map<string, (typeof records)[number]>();
  for (const r of records) {
    recordMap.set(formatDateOnlyIso(r.date), r);
  }

  let totalCompletedMinutes = 0;
  let completedDays = 0;
  let presentDays = 0;
  let incompleteDays = 0;
  let lateDays = 0;

  const days = [];
  for (let i = 0; i < 7; i += 1) {
    const dayDate = addDaysUtc(weekStart, i);
    const iso = formatDateOnlyIso(dayDate);
    const rec = recordMap.get(iso) ?? null;
    const session = classifyAttendanceSession(
      rec,
      today,
      now,
      policy.breakMinutes
    );

    if (rec && ["PRESENT", "LATE", "HALF_DAY"].includes(rec.status)) {
      presentDays += 1;
    }
    if (rec?.status === "LATE") {
      lateDays += 1;
    }
    if (session.isCompleted) {
      totalCompletedMinutes += session.completedMinutes;
      completedDays += 1;
    } else if (
      session.sessionState === "ACTIVE" ||
      session.sessionState === "INCOMPLETE"
    ) {
      incompleteDays += 1;
    }

    days.push({
      date: iso,
      isoWeekday: getIsoWeekdayUtc(dayDate),
      status: rec?.status ?? null,
      checkIn: rec?.checkIn ?? null,
      checkOut: rec?.checkOut ?? null,
      completedMinutes: session.completedMinutes,
      liveElapsedMinutes: session.liveElapsedMinutes,
      sessionState: session.sessionState,
      isCompleted: session.isCompleted,
    });
  }

  const policySummary = buildPolicySummary(policy);
  const expectedWeeklyMinutes =
    policySummary.expectedDailyMinutes !== null &&
    policySummary.isWeeklyDaysConfigured
      ? policySummary.expectedDailyMinutes *
        policySummary.weeklyWorkingDays.length
      : null;

  return {
    weekStart: formatDateOnlyIso(weekStart),
    weekEnd: formatDateOnlyIso(weekEnd),
    summary: {
      totalCompletedMinutes,
      completedDays,
      presentDays,
      incompleteDays,
      lateDays,
      averageMinutesPerCompletedDay:
        completedDays > 0 ? Math.round(totalCompletedMinutes / completedDays) : 0,
      expectedWeeklyMinutes,
    },
    days,
    policySummary,
  };
}

export async function getPersonalMonthlyWorkingHours(
  userId: string,
  query: PersonalMonthlyQueryInput
) {
  const policy = await getOrCreateAttendancePolicy();
  const now = new Date();
  const today = getDateOnlyInTimezone(now, policy.timezone);
  const { startDate, endDate, label } = resolveDateWindow(query, today);
  const skip = (query.page - 1) * query.limit;

  const rangeWhere: Prisma.AttendanceWhereInput = {
    userId,
    date: { gte: startDate, lte: endDate },
  };

  const [userRow, allRangeRecords, approvedLeaves, totalCount, pagedRecords] =
    await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, createdAt: true },
      }),
      prisma.attendance.findMany({
        where: rangeWhere,
        orderBy: { date: "asc" },
      }),
      prisma.leaveRequest.findMany({
        where: {
          userId,
          status: "APPROVED",
          startDate: { lte: endDate },
          endDate: { gte: startDate },
        },
        select: { startDate: true, endDate: true },
      }),
      prisma.attendance.count({ where: rangeWhere }),
      prisma.attendance.findMany({
        where: rangeWhere,
        orderBy: { date: "desc" },
        skip,
        take: query.limit,
      }),
    ]);

  if (!userRow) {
    throw new AppError("User account not found.", 404);
  }

  let totalCompletedMinutes = 0;
  let completedDays = 0;
  let presentDays = 0;
  let lateArrivals = 0;
  let halfDays = 0;
  let incompleteSessions = 0;
  const attendedDates = new Set<string>();

  const dailySeries = allRangeRecords.map((rec) => {
    const iso = formatDateOnlyIso(rec.date);
    const session = classifyAttendanceSession(
      rec,
      today,
      now,
      policy.breakMinutes
    );

    if (["PRESENT", "LATE", "HALF_DAY"].includes(rec.status)) {
      presentDays += 1;
      attendedDates.add(iso);
    }
    if (rec.status === "LATE") lateArrivals += 1;
    if (rec.status === "HALF_DAY") halfDays += 1;

    if (session.isCompleted) {
      totalCompletedMinutes += session.completedMinutes;
      completedDays += 1;
    } else if (
      session.sessionState === "ACTIVE" ||
      session.sessionState === "INCOMPLETE"
    ) {
      incompleteSessions += 1;
    }

    return {
      date: iso,
      workingMinutes: session.completedMinutes,
      status: rec.status,
      isCompleted: session.isCompleted,
      sessionState: session.sessionState,
    };
  });

  const absentDays = computeConfiguredAbsentDays({
    startDate,
    endDate,
    today,
    userCreatedAt: userRow.createdAt,
    weeklyWorkingDays: policy.weeklyWorkingDays,
    attendedDates,
    approvedLeaves,
  });

  const records = pagedRecords.map((rec) => ({
    ...rec,
    ...classifyAttendanceSession(rec, today, now, policy.breakMinutes),
  }));

  const policySummary = buildPolicySummary(policy);

  return {
    periodLabel: label,
    startDate: formatDateOnlyIso(startDate),
    endDate: formatDateOnlyIso(endDate),
    summary: {
      totalCompletedMinutes,
      completedDays,
      averageMinutesPerCompletedDay:
        completedDays > 0 ? Math.round(totalCompletedMinutes / completedDays) : 0,
      presentDays,
      absentDays,
      lateArrivals,
      halfDays,
      incompleteSessions,
    },
    dailySeries,
    records,
    pagination: {
      total: totalCount,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(totalCount / query.limit) || 1,
    },
    policySummary,
  };
}

export async function getWorkforceWorkingHours(
  query: WorkforceWorkingHoursQueryInput,
  callerRole: Role
) {
  const policy = await getOrCreateAttendancePolicy();
  const now = new Date();
  const today = getDateOnlyInTimezone(now, policy.timezone);
  const { startDate, endDate } = resolveDateWindow(
    { startDate: query.startDate, endDate: query.endDate },
    today
  );
  const skip = (query.page - 1) * query.limit;

  const allowedRoles: Role[] =
    callerRole === "ADMIN" ? ["EMPLOYEE", "HR", "ADMIN"] : ["EMPLOYEE", "HR"];

  const userWhere: Prisma.UserWhereInput = {
    role: { in: allowedRoles },
    isActive: true,
    ...(query.departmentId ? { departmentId: query.departmentId } : {}),
    ...(query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: "insensitive" } },
            { email: { contains: query.search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const completedAttendanceWhere: Prisma.AttendanceWhereInput = {
    date: { gte: startDate, lte: endDate },
    checkIn: { not: null },
    checkOut: { not: null },
    user: userWhere,
  };

  const incompleteAttendanceWhere: Prisma.AttendanceWhereInput = {
    date: { gte: startDate, lte: endDate },
    checkIn: { not: null },
    checkOut: null,
    user: userWhere,
  };

  const [
    departments,
    scopedUsers,
    totalUsers,
    completedAgg,
    incompleteCount,
    userCompletedGroups,
    userIncompleteGroups,
    userLateGroups,
    dailyGroups,
  ] = await Promise.all([
    prisma.department.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.user.findMany({
      where: userWhere,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        designation: true,
        department: {
          select: { id: true, name: true },
        },
      },
      orderBy: { name: "asc" },
      skip,
      take: query.limit,
    }),
    prisma.user.count({ where: userWhere }),
    prisma.attendance.aggregate({
      where: completedAttendanceWhere,
      _sum: { workingMinutes: true },
      _count: { id: true },
    }),
    prisma.attendance.count({ where: incompleteAttendanceWhere }),
    prisma.attendance.groupBy({
      by: ["userId"],
      where: completedAttendanceWhere,
      _sum: { workingMinutes: true },
      _count: { id: true },
      _max: { date: true },
    }),
    prisma.attendance.groupBy({
      by: ["userId"],
      where: incompleteAttendanceWhere,
      _count: { id: true },
    }),
    prisma.attendance.groupBy({
      by: ["userId"],
      where: {
        date: { gte: startDate, lte: endDate },
        status: "LATE",
        user: userWhere,
      },
      _count: { id: true },
    }),
    prisma.attendance.groupBy({
      by: ["date"],
      where: completedAttendanceWhere,
      _sum: { workingMinutes: true },
      _count: { id: true },
      orderBy: { date: "asc" },
    }),
  ]);

  // Also compute department-wise comparison across ALL users matching filter (unpaginated via groupBy)
  const allMatchingUsers = await prisma.user.findMany({
    where: userWhere,
    select: {
      id: true,
      departmentId: true,
      department: { select: { id: true, name: true } },
    },
  });

  const completedMap = new Map(
    userCompletedGroups.map((g) => [
      g.userId,
      {
        totalMinutes: g._sum.workingMinutes ?? 0,
        completedDays: g._count.id,
        lastDate: g._max.date ? formatDateOnlyIso(g._max.date) : null,
      },
    ])
  );
  const incompleteMap = new Map(
    userIncompleteGroups.map((g) => [g.userId, g._count.id])
  );
  const lateMap = new Map(userLateGroups.map((g) => [g.userId, g._count.id]));

  const deptTotals = new Map<
    string,
    {
      departmentId: string | null;
      departmentName: string;
      employeeCount: number;
      completedDays: number;
      totalWorkingMinutes: number;
    }
  >();

  for (const u of allMatchingUsers) {
    const key = u.department?.id ?? "unassigned";
    const name = u.department?.name ?? "Unassigned";
    const existing = deptTotals.get(key) ?? {
      departmentId: u.department?.id ?? null,
      departmentName: name,
      employeeCount: 0,
      completedDays: 0,
      totalWorkingMinutes: 0,
    };
    const stats = completedMap.get(u.id);
    existing.employeeCount += 1;
    existing.completedDays += stats?.completedDays ?? 0;
    existing.totalWorkingMinutes += stats?.totalMinutes ?? 0;
    deptTotals.set(key, existing);
  }

  const departmentSummary = Array.from(deptTotals.values())
    .map((d) => ({
      ...d,
      averageMinutesPerEmployee:
        d.employeeCount > 0
          ? Math.round(d.totalWorkingMinutes / d.employeeCount)
          : 0,
    }))
    .sort((a, b) => b.totalWorkingMinutes - a.totalWorkingMinutes);

  const employees = scopedUsers.map((u) => {
    const completed = completedMap.get(u.id);
    const totalMinutes = completed?.totalMinutes ?? 0;
    const completedDays = completed?.completedDays ?? 0;
    return {
      userId: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      designation: u.designation,
      department: u.department,
      completedDays,
      incompleteSessions: incompleteMap.get(u.id) ?? 0,
      lateDays: lateMap.get(u.id) ?? 0,
      totalWorkingMinutes: totalMinutes,
      averageMinutesPerDay:
        completedDays > 0 ? Math.round(totalMinutes / completedDays) : 0,
      lastAttendanceDate: completed?.lastDate ?? null,
    };
  });

  const totalCompletedMinutes = completedAgg._sum.workingMinutes ?? 0;
  const totalCompletedLogs = completedAgg._count.id;

  const dailySeries = dailyGroups.map((g) => ({
    date: formatDateOnlyIso(g.date),
    workingMinutes: g._sum.workingMinutes ?? 0,
    completedCount: g._count.id,
  }));

  return {
    startDate: formatDateOnlyIso(startDate),
    endDate: formatDateOnlyIso(endDate),
    summary: {
      totalWorkforceMinutes: totalCompletedMinutes,
      totalCompletedLogs,
      incompleteSessionsCount: incompleteCount,
      scopedStaffCount: totalUsers,
      averageMinutesPerEmployee:
        totalUsers > 0 ? Math.round(totalCompletedMinutes / totalUsers) : 0,
      averageMinutesPerLog:
        totalCompletedLogs > 0
          ? Math.round(totalCompletedMinutes / totalCompletedLogs)
          : 0,
    },
    departmentSummary,
    dailySeries,
    employees,
    departments,
    pagination: {
      total: totalUsers,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(totalUsers / query.limit) || 1,
    },
    policySummary: buildPolicySummary(policy),
  };
}

export async function getEmployeeWorkingHoursDetails(
  targetUserId: string,
  query: PersonalMonthlyQueryInput,
  caller: { id: string; role: Role }
) {
  if (caller.role === "EMPLOYEE" && caller.id !== targetUserId) {
    throw new AppError(
      "You can only inspect your own working hours details.",
      403
    );
  }

  const targetUser = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      designation: true,
      isActive: true,
      createdAt: true,
      department: {
        select: { id: true, name: true },
      },
    },
  });

  if (!targetUser) {
    throw new AppError("Employee account not found.", 404);
  }

  if (caller.role === "HR" && targetUser.role === "ADMIN") {
    throw new AppError(
      "HR users cannot access Administrator working-hour records.",
      403
    );
  }

  const [monthlyData, weeklyData] = await Promise.all([
    getPersonalMonthlyWorkingHours(targetUserId, query),
    getPersonalWeeklyWorkingHours(targetUserId, {}),
  ]);

  return {
    employee: targetUser,
    weeklySummary: weeklyData.summary,
    ...monthlyData,
  };
}
