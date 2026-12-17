import { prisma } from "../config/prisma.js";
import type { Prisma, Role } from "../generated/prisma/client.js";
import { recordAuditLog } from "./audit.service.js";
import { getOrCreateAttendancePolicy } from "./attendance.service.js";
import {
  buildPolicySummary,
  classifyAttendanceSession,
  resolveDateWindow,
} from "./working-hours.service.js";
import {
  addDaysUtc,
  formatDateOnlyIso,
  getDateOnlyInTimezone,
  getStartOfWeekMondayUtc,
} from "../utils/date.js";
import type { ReportQueryInput } from "../validators/working-hours.validator.js";

function sanitizeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? "" : String(value);
  const formulaSafe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(formulaSafe)) {
    return `"${formulaSafe.replace(/"/g, '""')}"`;
  }
  return formulaSafe;
}

function buildCsvString(headers: string[], rows: unknown[][]): string {
  const lines = [
    headers.map((h) => sanitizeCsvCell(h)).join(","),
    ...rows.map((row) => row.map((cell) => sanitizeCsvCell(cell)).join(",")),
  ];
  return `${lines.join("\r\n")}\r\n`;
}

function formatIsoTimeInTimezone(
  date: Date | null,
  timeZone: string
): string {
  if (!date) return "";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

function buildScopedUserWhere(
  caller: { id: string; role: Role },
  query: ReportQueryInput
): Prisma.UserWhereInput {
  if (caller.role === "EMPLOYEE") {
    return { id: caller.id };
  }

  const allowedRoles: Role[] =
    caller.role === "ADMIN" ? ["EMPLOYEE", "HR", "ADMIN"] : ["EMPLOYEE", "HR"];

  return {
    role: { in: allowedRoles },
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
}

export async function getAttendanceReport(
  caller: { id: string; role: Role },
  query: ReportQueryInput
) {
  const policy = await getOrCreateAttendancePolicy();
  const now = new Date();
  const today = getDateOnlyInTimezone(now, policy.timezone);
  const { startDate, endDate, label } = resolveDateWindow(query, today);

  const userWhere = buildScopedUserWhere(caller, query);
  const attendanceWhere: Prisma.AttendanceWhereInput = {
    date: { gte: startDate, lte: endDate },
    ...(query.status ? { status: query.status } : {}),
    user: userWhere,
  };

  if (query.format === "csv") {
    const exportRows = await prisma.attendance.findMany({
      where: attendanceWhere,
      include: {
        user: {
          select: {
            name: true,
            email: true,
            role: true,
            designation: true,
            department: { select: { name: true } },
          },
        },
      },
      orderBy: [{ date: "desc" }, { user: { name: "asc" } }],
      take: 10000,
    });

    const headers = [
      "Date",
      "Employee Name",
      "Email",
      "Role",
      "Department",
      "Designation",
      "Check-In (" + policy.timezone + ")",
      "Check-Out (" + policy.timezone + ")",
      "Session State",
      "Net Working Minutes",
      "Net Working Hours",
      "Status",
    ];

    const rows = exportRows.map((row) => {
      const session = classifyAttendanceSession(
        row,
        today,
        now,
        policy.breakMinutes
      );
      const mins = session.isCompleted ? row.workingMinutes : 0;
      const hoursDecimal = (mins / 60).toFixed(2);
      return [
        formatDateOnlyIso(row.date),
        row.user.name,
        row.user.email,
        row.user.role,
        row.user.department?.name ?? "Unassigned",
        row.user.designation ?? "",
        formatIsoTimeInTimezone(row.checkIn, policy.timezone),
        formatIsoTimeInTimezone(row.checkOut, policy.timezone),
        session.sessionState,
        mins,
        hoursDecimal,
        row.status,
      ];
    });

    await recordAuditLog(prisma, {
      actorId: caller.id,
      entityType: "REPORT",
      action: "ATTENDANCE_REPORT_EXPORTED_CSV",
      metadata: {
        role: caller.role,
        startDate: formatDateOnlyIso(startDate),
        endDate: formatDateOnlyIso(endDate),
        statusFilter: query.status ?? null,
        departmentId: caller.role === "EMPLOYEE" ? null : query.departmentId ?? null,
        exportedRowCount: exportRows.length,
      },
    });

    return {
      format: "csv" as const,
      filename: `attendance-report-${formatDateOnlyIso(startDate)}-to-${formatDateOnlyIso(endDate)}.csv`,
      csvContent: buildCsvString(headers, rows),
    };
  }

  const skip = (query.page - 1) * query.limit;
  const yearStart = new Date(Date.UTC(endDate.getUTCFullYear(), 0, 1));
  const yearEnd = new Date(Date.UTC(endDate.getUTCFullYear(), 11, 31));

  const [
    departments,
    allRangeRecords,
    totalRecords,
    pagedRecords,
    yearAttendanceRows,
  ] = await Promise.all([
    caller.role === "EMPLOYEE"
      ? Promise.resolve([])
      : prisma.department.findMany({
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        }),
    prisma.attendance.findMany({
      where: attendanceWhere,
      select: {
        date: true,
        status: true,
        checkIn: true,
        checkOut: true,
        workingMinutes: true,
        user: {
          select: {
            id: true,
            departmentId: true,
            department: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: { date: "asc" },
    }),
    prisma.attendance.count({ where: attendanceWhere }),
    prisma.attendance.findMany({
      where: attendanceWhere,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            designation: true,
            department: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      skip,
      take: query.limit,
    }),
    prisma.attendance.findMany({
      where: {
        date: { gte: yearStart, lte: yearEnd },
        user: userWhere,
      },
      select: {
        date: true,
        status: true,
        checkIn: true,
        checkOut: true,
        workingMinutes: true,
      },
    }),
  ]);

  let presentCount = 0;
  let lateCount = 0;
  let halfDayCount = 0;
  let onLeaveCount = 0;
  let absentCount = 0;
  let pendingCount = 0;
  let completedLogsCount = 0;
  let incompleteLogsCount = 0;
  let totalCompletedWorkingMinutes = 0;

  const dailyMap = new Map<
    string,
    {
      date: string;
      presentCount: number;
      lateCount: number;
      halfDayCount: number;
      onLeaveCount: number;
      completedMinutes: number;
    }
  >();

  const deptMap = new Map<
    string,
    {
      departmentId: string | null;
      departmentName: string;
      uniqueUserIds: Set<string>;
      presentLogs: number;
      lateLogs: number;
      halfDayLogs: number;
      completedLogs: number;
      totalWorkingMinutes: number;
    }
  >();

  for (const row of allRangeRecords) {
    const iso = formatDateOnlyIso(row.date);
    const session = classifyAttendanceSession(
      row,
      today,
      now,
      policy.breakMinutes
    );

    if (row.status === "PRESENT") presentCount += 1;
    if (row.status === "LATE") lateCount += 1;
    if (row.status === "HALF_DAY") halfDayCount += 1;
    if (row.status === "ON_LEAVE") onLeaveCount += 1;
    if (row.status === "ABSENT") absentCount += 1;
    if (row.status === "PENDING") pendingCount += 1;

    if (session.isCompleted) {
      completedLogsCount += 1;
      totalCompletedWorkingMinutes += row.workingMinutes;
    } else if (
      session.sessionState === "ACTIVE" ||
      session.sessionState === "INCOMPLETE"
    ) {
      incompleteLogsCount += 1;
    }

    const dayBucket = dailyMap.get(iso) ?? {
      date: iso,
      presentCount: 0,
      lateCount: 0,
      halfDayCount: 0,
      onLeaveCount: 0,
      completedMinutes: 0,
    };
    if (row.status === "PRESENT") dayBucket.presentCount += 1;
    if (row.status === "LATE") dayBucket.lateCount += 1;
    if (row.status === "HALF_DAY") dayBucket.halfDayCount += 1;
    if (row.status === "ON_LEAVE") dayBucket.onLeaveCount += 1;
    if (session.isCompleted) dayBucket.completedMinutes += row.workingMinutes;
    dailyMap.set(iso, dayBucket);

    const deptKey = row.user.department?.id ?? "unassigned";
    const deptName = row.user.department?.name ?? "Unassigned";
    const deptBucket = deptMap.get(deptKey) ?? {
      departmentId: row.user.department?.id ?? null,
      departmentName: deptName,
      uniqueUserIds: new Set<string>(),
      presentLogs: 0,
      lateLogs: 0,
      halfDayLogs: 0,
      completedLogs: 0,
      totalWorkingMinutes: 0,
    };
    deptBucket.uniqueUserIds.add(row.user.id);
    if (["PRESENT", "LATE", "HALF_DAY"].includes(row.status)) {
      deptBucket.presentLogs += 1;
    }
    if (row.status === "LATE") deptBucket.lateLogs += 1;
    if (row.status === "HALF_DAY") deptBucket.halfDayLogs += 1;
    if (session.isCompleted) {
      deptBucket.completedLogs += 1;
      deptBucket.totalWorkingMinutes += row.workingMinutes;
    }
    deptMap.set(deptKey, deptBucket);
  }

  const dailyTrends = Array.from(dailyMap.values());
  const lateArrivalTrends = dailyTrends.map((d) => ({
    date: d.date,
    lateCount: d.lateCount,
  }));

  const departmentComparison = Array.from(deptMap.values())
    .map((d) => ({
      departmentId: d.departmentId,
      departmentName: d.departmentName,
      activeStaffInLogs: d.uniqueUserIds.size,
      presentLogs: d.presentLogs,
      lateLogs: d.lateLogs,
      halfDayLogs: d.halfDayLogs,
      completedLogs: d.completedLogs,
      totalWorkingMinutes: d.totalWorkingMinutes,
      averageMinutesPerLog:
        d.completedLogs > 0
          ? Math.round(d.totalWorkingMinutes / d.completedLogs)
          : 0,
    }))
    .sort((a, b) => b.totalWorkingMinutes - a.totalWorkingMinutes);

  const monthBuckets = new Map<
    string,
    {
      month: string;
      totalLogs: number;
      presentLogs: number;
      lateLogs: number;
      halfDayLogs: number;
      completedLogs: number;
      totalWorkingMinutes: number;
    }
  >();

  for (const row of yearAttendanceRows) {
    const monthKey = formatDateOnlyIso(row.date).slice(0, 7);
    const bucket = monthBuckets.get(monthKey) ?? {
      month: monthKey,
      totalLogs: 0,
      presentLogs: 0,
      lateLogs: 0,
      halfDayLogs: 0,
      completedLogs: 0,
      totalWorkingMinutes: 0,
    };
    bucket.totalLogs += 1;
    if (row.status === "PRESENT") bucket.presentLogs += 1;
    if (row.status === "LATE") bucket.lateLogs += 1;
    if (row.status === "HALF_DAY") bucket.halfDayLogs += 1;
    if (row.checkIn && row.checkOut) {
      bucket.completedLogs += 1;
      bucket.totalWorkingMinutes += row.workingMinutes;
    }
    monthBuckets.set(monthKey, bucket);
  }

  const monthlyStats = Array.from(monthBuckets.values()).sort((a, b) =>
    a.month.localeCompare(b.month)
  );

  return {
    format: "json" as const,
    periodLabel: label,
    startDate: formatDateOnlyIso(startDate),
    endDate: formatDateOnlyIso(endDate),
    summary: {
      totalLogs: allRangeRecords.length,
      presentCount,
      lateCount,
      halfDayCount,
      onLeaveCount,
      absentCount,
      pendingCount,
      completedLogsCount,
      incompleteLogsCount,
      totalCompletedWorkingMinutes,
      averageMinutesPerCompletedLog:
        completedLogsCount > 0
          ? Math.round(totalCompletedWorkingMinutes / completedLogsCount)
          : 0,
    },
    dailyTrends,
    lateArrivalTrends,
    departmentComparison,
    monthlyStats,
    departments,
    records: pagedRecords.map((rec) => ({
      ...rec,
      ...classifyAttendanceSession(rec, today, now, policy.breakMinutes),
    })),
    pagination: {
      total: totalRecords,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(totalRecords / query.limit) || 1,
    },
    policySummary: buildPolicySummary(policy),
  };
}

export async function getWorkingHoursReport(
  caller: { id: string; role: Role },
  query: ReportQueryInput
) {
  const policy = await getOrCreateAttendancePolicy();
  const now = new Date();
  const today = getDateOnlyInTimezone(now, policy.timezone);
  const { startDate, endDate, label } = resolveDateWindow(query, today);

  const userWhere = buildScopedUserWhere(caller, query);

  const completedWhere: Prisma.AttendanceWhereInput = {
    date: { gte: startDate, lte: endDate },
    checkIn: { not: null },
    checkOut: { not: null },
    user: userWhere,
  };

  if (query.format === "csv") {
    const [scopedUsers, userGroups, lateGroups, incompleteGroups] =
      await Promise.all([
        prisma.user.findMany({
          where: userWhere,
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            designation: true,
            department: { select: { name: true } },
          },
          orderBy: { name: "asc" },
          take: 5000,
        }),
        prisma.attendance.groupBy({
          by: ["userId"],
          where: completedWhere,
          _sum: { workingMinutes: true },
          _count: { id: true },
          _max: { date: true },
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
          by: ["userId"],
          where: {
            date: { gte: startDate, lte: endDate },
            checkIn: { not: null },
            checkOut: null,
            user: userWhere,
          },
          _count: { id: true },
        }),
      ]);

    const completedMap = new Map(
      userGroups.map((g) => [
        g.userId,
        {
          totalMinutes: g._sum.workingMinutes ?? 0,
          completedDays: g._count.id,
          lastDate: g._max.date ? formatDateOnlyIso(g._max.date) : "",
        },
      ])
    );
    const lateMap = new Map(lateGroups.map((g) => [g.userId, g._count.id]));
    const incompleteMap = new Map(
      incompleteGroups.map((g) => [g.userId, g._count.id])
    );

    const headers = [
      "Period Start",
      "Period End",
      "Employee Name",
      "Email",
      "Role",
      "Department",
      "Designation",
      "Completed Days",
      "Incomplete Sessions",
      "Late Arrivals",
      "Total Completed Minutes",
      "Total Completed Hours",
      "Avg Daily Minutes",
      "Avg Daily Hours",
      "Last Attendance Date",
    ];

    const rows = scopedUsers.map((u) => {
      const stats = completedMap.get(u.id);
      const mins = stats?.totalMinutes ?? 0;
      const days = stats?.completedDays ?? 0;
      const avgMins = days > 0 ? Math.round(mins / days) : 0;
      return [
        formatDateOnlyIso(startDate),
        formatDateOnlyIso(endDate),
        u.name,
        u.email,
        u.role,
        u.department?.name ?? "Unassigned",
        u.designation ?? "",
        days,
        incompleteMap.get(u.id) ?? 0,
        lateMap.get(u.id) ?? 0,
        mins,
        (mins / 60).toFixed(2),
        avgMins,
        (avgMins / 60).toFixed(2),
        stats?.lastDate ?? "",
      ];
    });

    await recordAuditLog(prisma, {
      actorId: caller.id,
      entityType: "REPORT",
      action: "WORKING_HOURS_REPORT_EXPORTED_CSV",
      metadata: {
        role: caller.role,
        startDate: formatDateOnlyIso(startDate),
        endDate: formatDateOnlyIso(endDate),
        departmentId: caller.role === "EMPLOYEE" ? null : query.departmentId ?? null,
        exportedRowCount: scopedUsers.length,
      },
    });

    return {
      format: "csv" as const,
      filename: `working-hours-report-${formatDateOnlyIso(startDate)}-to-${formatDateOnlyIso(endDate)}.csv`,
      csvContent: buildCsvString(headers, rows),
    };
  }

  const skip = (query.page - 1) * query.limit;

  const [
    departments,
    scopedUsers,
    totalUsers,
    allMatchingUsers,
    completedAgg,
    incompleteCount,
    userGroups,
    incompleteGroups,
    dailyGroups,
  ] = await Promise.all([
    caller.role === "EMPLOYEE"
      ? Promise.resolve([])
      : prisma.department.findMany({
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
        department: { select: { id: true, name: true } },
      },
      orderBy: { name: "asc" },
      skip,
      take: query.limit,
    }),
    prisma.user.count({ where: userWhere }),
    prisma.user.findMany({
      where: userWhere,
      select: {
        id: true,
        department: { select: { id: true, name: true } },
      },
    }),
    prisma.attendance.aggregate({
      where: completedWhere,
      _sum: { workingMinutes: true },
      _count: { id: true },
    }),
    prisma.attendance.count({
      where: {
        date: { gte: startDate, lte: endDate },
        checkIn: { not: null },
        checkOut: null,
        user: userWhere,
      },
    }),
    prisma.attendance.groupBy({
      by: ["userId"],
      where: completedWhere,
      _sum: { workingMinutes: true },
      _count: { id: true },
      _max: { date: true },
    }),
    prisma.attendance.groupBy({
      by: ["userId"],
      where: {
        date: { gte: startDate, lte: endDate },
        checkIn: { not: null },
        checkOut: null,
        user: userWhere,
      },
      _count: { id: true },
    }),
    prisma.attendance.groupBy({
      by: ["date"],
      where: completedWhere,
      _sum: { workingMinutes: true },
      _count: { id: true },
      orderBy: { date: "asc" },
    }),
  ]);

  const completedMap = new Map(
    userGroups.map((g) => [
      g.userId,
      {
        totalMinutes: g._sum.workingMinutes ?? 0,
        completedDays: g._count.id,
        lastDate: g._max.date ? formatDateOnlyIso(g._max.date) : null,
      },
    ])
  );
  const incompleteMap = new Map(
    incompleteGroups.map((g) => [g.userId, g._count.id])
  );

  // Weekly aggregation from daily completed groups
  const weeklyMap = new Map<
    string,
    {
      weekStart: string;
      weekEnd: string;
      totalWorkingMinutes: number;
      completedLogs: number;
    }
  >();

  for (const g of dailyGroups) {
    const monday = getStartOfWeekMondayUtc(g.date);
    const weekStartIso = formatDateOnlyIso(monday);
    const weekEndIso = formatDateOnlyIso(addDaysUtc(monday, 6));
    const bucket = weeklyMap.get(weekStartIso) ?? {
      weekStart: weekStartIso,
      weekEnd: weekEndIso,
      totalWorkingMinutes: 0,
      completedLogs: 0,
    };
    bucket.totalWorkingMinutes += g._sum.workingMinutes ?? 0;
    bucket.completedLogs += g._count.id;
    weeklyMap.set(weekStartIso, bucket);
  }

  // Department breakdown
  const deptMap = new Map<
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
    const bucket = deptMap.get(key) ?? {
      departmentId: u.department?.id ?? null,
      departmentName: name,
      employeeCount: 0,
      completedDays: 0,
      totalWorkingMinutes: 0,
    };
    const stats = completedMap.get(u.id);
    bucket.employeeCount += 1;
    bucket.completedDays += stats?.completedDays ?? 0;
    bucket.totalWorkingMinutes += stats?.totalMinutes ?? 0;
    deptMap.set(key, bucket);
  }

  const departmentComparison = Array.from(deptMap.values())
    .map((d) => ({
      ...d,
      averageMinutesPerEmployee:
        d.employeeCount > 0
          ? Math.round(d.totalWorkingMinutes / d.employeeCount)
          : 0,
    }))
    .sort((a, b) => b.totalWorkingMinutes - a.totalWorkingMinutes);

  const totalCompletedMinutes = completedAgg._sum.workingMinutes ?? 0;
  const totalCompletedLogs = completedAgg._count.id;

  return {
    format: "json" as const,
    periodLabel: label,
    startDate: formatDateOnlyIso(startDate),
    endDate: formatDateOnlyIso(endDate),
    summary: {
      totalCompletedMinutes,
      totalCompletedLogs,
      incompleteSessionsCount: incompleteCount,
      scopedStaffCount: totalUsers,
      averageMinutesPerEmployee:
        totalUsers > 0 ? Math.round(totalCompletedMinutes / totalUsers) : 0,
      averageMinutesPerCompletedDay:
        totalCompletedLogs > 0
          ? Math.round(totalCompletedMinutes / totalCompletedLogs)
          : 0,
    },
    dailySeries: dailyGroups.map((g) => ({
      date: formatDateOnlyIso(g.date),
      workingMinutes: g._sum.workingMinutes ?? 0,
      completedCount: g._count.id,
    })),
    weeklySeries: Array.from(weeklyMap.values()),
    departmentComparison,
    departments,
    employees: scopedUsers.map((u) => {
      const stats = completedMap.get(u.id);
      const totalMinutes = stats?.totalMinutes ?? 0;
      const completedDays = stats?.completedDays ?? 0;
      return {
        userId: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        designation: u.designation,
        department: u.department,
        completedDays,
        incompleteSessions: incompleteMap.get(u.id) ?? 0,
        totalWorkingMinutes: totalMinutes,
        averageMinutesPerDay:
          completedDays > 0 ? Math.round(totalMinutes / completedDays) : 0,
        lastAttendanceDate: stats?.lastDate ?? null,
      };
    }),
    pagination: {
      total: totalUsers,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(totalUsers / query.limit) || 1,
    },
    policySummary: buildPolicySummary(policy),
  };
}
