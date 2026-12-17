import { prisma } from "../config/prisma.js";
import { Prisma } from "../generated/prisma/client.js";
import type { AttendanceStatus, Role } from "../generated/prisma/enums.js";
import { recordAuditLog } from "./audit.service.js";
import { dispatchWorkflowEmailsNonBlocking } from "./email.service.js";
import { createNotifications } from "./notification.service.js";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";
import {
  invalidateEmployeeDashboardCache,
  invalidateHrDashboardCache,
} from "../utils/appCaches.js";
import { TtlCache } from "../utils/memoryCache.js";
import {
  calculateWorkingMinutes,
  determineAttendanceStatus,
  determineCheckInStatus,
  formatDateOnlyIso,
  getDateOnlyInTimezone,
  parseDateOnly,
} from "../utils/date.js";
import type {
  ListMyAttendanceQueryInput,
  ListWorkforceAttendanceQueryInput,
  UpdateAttendanceInput,
  UpdateAttendancePolicyInput,
} from "../validators/attendance.validator.js";

const attendanceUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  designation: true,
  department: {
    select: {
      id: true,
      name: true,
    },
  },
} as const;

const ATTENDANCE_POLICY_CACHE_KEY = "DEFAULT";
const attendancePolicyCache = new TtlCache<
  Awaited<ReturnType<typeof loadOrCreateAttendancePolicy>>
>(5 * 60 * 1000, 5, "attendance_policy");

export function invalidateAttendancePolicyCache(): void {
  attendancePolicyCache.delete(ATTENDANCE_POLICY_CACHE_KEY);
}

async function loadOrCreateAttendancePolicy() {
  const existing = await prisma.attendancePolicy.findUnique({
    where: { key: "DEFAULT" },
  });
  if (existing) {
    return existing;
  }

  try {
    return await prisma.attendancePolicy.create({
      data: {
        key: "DEFAULT",
        timezone: env.COMPANY_TIMEZONE,
        gracePeriodMinutes: 15,
        minHalfDayMinutes: 240,
        breakMinutes: 0,
      },
    });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      const retry = await prisma.attendancePolicy.findUnique({
        where: { key: "DEFAULT" },
      });
      if (retry) return retry;
    }
    throw err;
  }
}

export async function getOrCreateAttendancePolicy() {
  const cached = attendancePolicyCache.get(ATTENDANCE_POLICY_CACHE_KEY);
  if (cached) {
    return cached;
  }

  const policy = await loadOrCreateAttendancePolicy();
  attendancePolicyCache.set(ATTENDANCE_POLICY_CACHE_KEY, policy);
  return policy;
}

export async function updateAttendancePolicy(
  actorId: string,
  input: UpdateAttendancePolicyInput
) {
  const current = await getOrCreateAttendancePolicy();

  if (
    input.minFullDayMinutes !== undefined &&
    input.minFullDayMinutes !== null
  ) {
    const nextHalfDay = input.minHalfDayMinutes ?? current.minHalfDayMinutes;
    if (input.minFullDayMinutes < nextHalfDay) {
      throw new AppError(
        "Minimum full-day minutes cannot be less than minimum half-day minutes.",
        400
      );
    }
  }

  const deduplicatedWorkingDays =
    input.weeklyWorkingDays !== undefined
      ? Array.from(new Set(input.weeklyWorkingDays)).sort((a, b) => a - b)
      : undefined;

  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.attendancePolicy.update({
      where: { key: "DEFAULT" },
      data: {
        ...(input.timezone !== undefined ? { timezone: input.timezone } : {}),
        ...(input.workStartTime !== undefined
          ? { workStartTime: input.workStartTime }
          : {}),
        ...(input.workEndTime !== undefined
          ? { workEndTime: input.workEndTime }
          : {}),
        ...(input.gracePeriodMinutes !== undefined
          ? { gracePeriodMinutes: input.gracePeriodMinutes }
          : {}),
        ...(input.expectedDailyMinutes !== undefined
          ? { expectedDailyMinutes: input.expectedDailyMinutes }
          : {}),
        ...(input.minFullDayMinutes !== undefined
          ? { minFullDayMinutes: input.minFullDayMinutes }
          : {}),
        ...(input.minHalfDayMinutes !== undefined
          ? { minHalfDayMinutes: input.minHalfDayMinutes }
          : {}),
        ...(input.breakMinutes !== undefined
          ? { breakMinutes: input.breakMinutes }
          : {}),
        ...(deduplicatedWorkingDays !== undefined
          ? { weeklyWorkingDays: deduplicatedWorkingDays }
          : {}),
        ...(input.allowOvernightShifts !== undefined
          ? { allowOvernightShifts: input.allowOvernightShifts }
          : {}),
      },
    });

    await recordAuditLog(tx, {
      actorId,
      entityType: "ATTENDANCE_POLICY",
      entityId: row.id,
      action: "ATTENDANCE_POLICY_UPDATED",
      metadata: {
        previous: {
          timezone: current.timezone,
          workStartTime: current.workStartTime,
          workEndTime: current.workEndTime,
          gracePeriodMinutes: current.gracePeriodMinutes,
          expectedDailyMinutes: current.expectedDailyMinutes,
          minFullDayMinutes: current.minFullDayMinutes,
          minHalfDayMinutes: current.minHalfDayMinutes,
          breakMinutes: current.breakMinutes,
          weeklyWorkingDays: current.weeklyWorkingDays,
          allowOvernightShifts: current.allowOvernightShifts,
        },
        updated: {
          timezone: row.timezone,
          workStartTime: row.workStartTime,
          workEndTime: row.workEndTime,
          gracePeriodMinutes: row.gracePeriodMinutes,
          expectedDailyMinutes: row.expectedDailyMinutes,
          minFullDayMinutes: row.minFullDayMinutes,
          minHalfDayMinutes: row.minHalfDayMinutes,
          breakMinutes: row.breakMinutes,
          weeklyWorkingDays: row.weeklyWorkingDays,
          allowOvernightShifts: row.allowOvernightShifts,
        },
      },
    });

    const activeStaff = await tx.user.findMany({
      where: {
        isActive: true,
        role: { in: ["EMPLOYEE", "HR"] },
      },
      select: { id: true },
    });

    await createNotifications(
      tx,
      activeStaff.map((staff) => ({
        userId: staff.id,
        title: "Work & Attendance Policy Updated",
        message: `Company attendance policy was updated (${row.timezone}, break: ${row.breakMinutes}m).`,
        type: "ADMIN_POLICY_UPDATED",
        entityType: "ATTENDANCE_POLICY",
        entityId: row.id,
        metadata: {
          timezone: row.timezone,
          workStartTime: row.workStartTime,
          workEndTime: row.workEndTime,
          breakMinutes: row.breakMinutes,
        },
      }))
    );

    return row;
  });

  attendancePolicyCache.set(ATTENDANCE_POLICY_CACHE_KEY, updated);
  invalidateHrDashboardCache();
  invalidateEmployeeDashboardCache();

  return updated;
}

export async function checkInUser(userId: string) {
  const policy = await getOrCreateAttendancePolicy();
  const now = new Date();
  const today = getDateOnlyInTimezone(now, policy.timezone);
  const initialStatus = determineCheckInStatus(now, policy);

  try {
    const createdRecord = await prisma.$transaction(async (tx) => {
      const approvedLeave = await tx.leaveRequest.findFirst({
        where: {
          userId,
          status: "APPROVED",
          startDate: { lte: today },
          endDate: { gte: today },
        },
        select: { id: true },
      });

      if (approvedLeave) {
        throw new AppError(
          "You have an approved leave for today and cannot check in.",
          400
        );
      }

      const existing = await tx.attendance.findUnique({
        where: {
          userId_date: {
            userId,
            date: today,
          },
        },
      });

      if (existing && existing.checkIn) {
        throw new AppError("You have already checked in today.", 409);
      }

      let record;
      if (existing) {
        const updated = await tx.attendance.updateMany({
          where: {
            id: existing.id,
            checkIn: null,
          },
          data: {
            checkIn: now,
            status: initialStatus,
          },
        });

        if (updated.count === 0) {
          throw new AppError("You have already checked in today.", 409);
        }

        record = await tx.attendance.findUniqueOrThrow({
          where: { id: existing.id },
        });
      } else {
        record = await tx.attendance.create({
          data: {
            userId,
            date: today,
            checkIn: now,
            status: initialStatus,
            workingMinutes: 0,
          },
        });
      }

      await recordAuditLog(tx, {
        actorId: userId,
        targetUserId: userId,
        entityType: "ATTENDANCE",
        entityId: record.id,
        action: "ATTENDANCE_CHECK_IN",
        metadata: {
          date: formatDateOnlyIso(today),
          timezone: policy.timezone,
          checkIn: now.toISOString(),
          status: record.status,
        },
      });

      return record;
    });

    invalidateHrDashboardCache();
    invalidateEmployeeDashboardCache(userId);
    return createdRecord;
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      throw new AppError("You have already checked in today.", 409);
    }
    throw err;
  }
}

export async function checkOutUser(userId: string) {
  const policy = await getOrCreateAttendancePolicy();
  const now = new Date();
  const today = getDateOnlyInTimezone(now, policy.timezone);

  const updatedRecord = await prisma.$transaction(async (tx) => {
    const record = await tx.attendance.findUnique({
      where: {
        userId_date: {
          userId,
          date: today,
        },
      },
    });

    if (!record || !record.checkIn) {
      throw new AppError(
        "You must check in before checking out for today.",
        404
      );
    }

    if (record.checkOut) {
      throw new AppError("You have already checked out today.", 409);
    }

    if (!policy.allowOvernightShifts) {
      const checkInDay = getDateOnlyInTimezone(record.checkIn, policy.timezone);
      if (checkInDay.getTime() !== today.getTime()) {
        throw new AppError(
          "Overnight shifts spanning multiple calendar days are disabled by company work policy.",
          400
        );
      }
    }

    const workingMinutes = calculateWorkingMinutes(
      record.checkIn,
      now,
      policy.breakMinutes
    );
    const status: AttendanceStatus = determineAttendanceStatus(workingMinutes, {
      initialStatus: record.status,
      policy,
    });

    const updated = await tx.attendance.updateMany({
      where: {
        id: record.id,
        checkOut: null,
      },
      data: {
        checkOut: now,
        workingMinutes,
        status,
      },
    });

    if (updated.count === 0) {
      throw new AppError("You have already checked out today.", 409);
    }

    const finalRecord = await tx.attendance.findUniqueOrThrow({
      where: { id: record.id },
    });

    await recordAuditLog(tx, {
      actorId: userId,
      targetUserId: userId,
      entityType: "ATTENDANCE",
      entityId: finalRecord.id,
      action: "ATTENDANCE_CHECK_OUT",
      metadata: {
        date: formatDateOnlyIso(today),
        timezone: policy.timezone,
        checkOut: now.toISOString(),
        workingMinutes,
        breakMinutesDeducted: policy.breakMinutes,
        previousStatus: record.status,
        status: finalRecord.status,
      },
    });

    return finalRecord;
  });

  invalidateHrDashboardCache();
  invalidateEmployeeDashboardCache(userId);
  return updatedRecord;
}

export async function getMyTodayAttendance(userId: string) {
  const policy = await getOrCreateAttendancePolicy();
  const today = getDateOnlyInTimezone(new Date(), policy.timezone);

  const attendance = await prisma.attendance.findUnique({
    where: {
      userId_date: {
        userId,
        date: today,
      },
    },
  });

  return {
    todayDate: formatDateOnlyIso(today),
    attendance,
    policy,
  };
}

export async function getMyAttendance(
  userId: string,
  query: ListMyAttendanceQueryInput
) {
  const policy = await getOrCreateAttendancePolicy();
  const today = getDateOnlyInTimezone(new Date(), policy.timezone);
  const skip = (query.page - 1) * query.limit;

  let dateFilter: Date | { gte?: Date; lte?: Date; lt?: Date } | undefined;
  if (query.date) {
    dateFilter = parseDateOnly(query.date);
  } else if (query.startDate || query.endDate) {
    dateFilter = {
      ...(query.startDate ? { gte: parseDateOnly(query.startDate) } : {}),
      ...(query.endDate ? { lte: parseDateOnly(query.endDate) } : {}),
    };
  } else if (query.month) {
    const [year, month] = query.month.split("-").map(Number);
    const startOfMonth = new Date(Date.UTC(year, month - 1, 1));
    const startOfNextMonth = new Date(Date.UTC(year, month, 1));
    dateFilter = { gte: startOfMonth, lt: startOfNextMonth };
  }

  const where = {
    userId,
    ...(dateFilter ? { date: dateFilter } : {}),
    ...(query.status ? { status: query.status } : {}),
  };

  const [todayRecord, aggregate, records, total] = await Promise.all([
    prisma.attendance.findUnique({
      where: {
        userId_date: {
          userId,
          date: today,
        },
      },
    }),
    prisma.attendance.aggregate({
      where,
      _sum: { workingMinutes: true },
      _count: { id: true },
    }),
    prisma.attendance.findMany({
      where,
      orderBy: { date: "desc" },
      skip,
      take: query.limit,
    }),
    prisma.attendance.count({ where }),
  ]);

  return {
    today: todayRecord,
    policy,
    summary: {
      totalDays: aggregate._count.id,
      totalWorkingMinutes: aggregate._sum.workingMinutes ?? 0,
    },
    records,
    pagination: {
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(total / query.limit) || 1,
    },
  };
}

export async function getWorkforceAttendance(
  query: ListWorkforceAttendanceQueryInput,
  callerRole: Role
) {
  const policy = await getOrCreateAttendancePolicy();
  const skip = (query.page - 1) * query.limit;

  const allowedRoles: Role[] =
    callerRole === "ADMIN" ? ["EMPLOYEE", "HR", "ADMIN"] : ["EMPLOYEE", "HR"];

  const userWhere: Prisma.UserWhereInput = {
    role: { in: allowedRoles },
    ...(query.departmentId ? { departmentId: query.departmentId } : {}),
    ...(query.search
      ? {
          OR: [
            {
              name: {
                contains: query.search,
                mode: "insensitive",
              },
            },
            {
              email: {
                contains: query.search,
                mode: "insensitive",
              },
            },
          ],
        }
      : {}),
  };

  let dateFilter: Date | Prisma.DateTimeFilter | undefined;
  if (query.date) {
    dateFilter = parseDateOnly(query.date);
  } else if (query.startDate || query.endDate) {
    dateFilter = {
      ...(query.startDate ? { gte: parseDateOnly(query.startDate) } : {}),
      ...(query.endDate ? { lte: parseDateOnly(query.endDate) } : {}),
    };
  }

  const where: Prisma.AttendanceWhereInput = {
    user: userWhere,
    ...(dateFilter ? { date: dateFilter } : {}),
    ...(query.status ? { status: query.status } : {}),
  };

  const summaryDate = query.date
    ? parseDateOnly(query.date)
    : query.endDate
      ? parseDateOnly(query.endDate)
      : getDateOnlyInTimezone(new Date(), policy.timezone);

  const [
    records,
    total,
    departments,
    activeStaffUsers,
    summaryDayAttendance,
    summaryDayLeaves,
  ] = await Promise.all([
    prisma.attendance.findMany({
      where,
      include: {
        user: {
          select: attendanceUserSelect,
        },
      },
      orderBy: [{ date: "desc" }, { checkIn: "desc" }],
      skip,
      take: query.limit,
    }),
    prisma.attendance.count({ where }),
    prisma.department.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.user.findMany({
      where: {
        isActive: true,
        role: { in: allowedRoles },
        ...(query.departmentId ? { departmentId: query.departmentId } : {}),
      },
      select: {
        id: true,
        departmentId: true,
      },
    }),
    prisma.attendance.findMany({
      where: {
        date: summaryDate,
        user: {
          role: { in: allowedRoles },
          ...(query.departmentId ? { departmentId: query.departmentId } : {}),
        },
      },
      select: {
        userId: true,
        status: true,
        user: {
          select: {
            departmentId: true,
          },
        },
      },
    }),
    prisma.leaveRequest.findMany({
      where: {
        status: "APPROVED",
        startDate: { lte: summaryDate },
        endDate: { gte: summaryDate },
        user: {
          isActive: true,
          role: { in: allowedRoles },
          ...(query.departmentId ? { departmentId: query.departmentId } : {}),
        },
      },
      select: {
        userId: true,
        user: {
          select: {
            departmentId: true,
          },
        },
      },
      distinct: ["userId"],
    }),
  ]);

  let presentCount = 0;
  let lateCount = 0;
  let halfDayCount = 0;
  let pendingCount = 0;
  const accountedPresentOrMarked = new Set<string>();
  const deptStatsMap = new Map<
    string,
    {
      totalEmployees: number;
      presentCount: number;
      lateCount: number;
      onLeaveCount: number;
    }
  >();

  for (const dept of departments) {
    deptStatsMap.set(dept.id, {
      totalEmployees: 0,
      presentCount: 0,
      lateCount: 0,
      onLeaveCount: 0,
    });
  }

  for (const staff of activeStaffUsers) {
    if (staff.departmentId && deptStatsMap.has(staff.departmentId)) {
      deptStatsMap.get(staff.departmentId)!.totalEmployees += 1;
    }
  }

  for (const row of summaryDayAttendance) {
    if (row.status === "PRESENT") {
      presentCount += 1;
      accountedPresentOrMarked.add(row.userId);
    } else if (row.status === "LATE") {
      lateCount += 1;
      accountedPresentOrMarked.add(row.userId);
    } else if (row.status === "HALF_DAY") {
      halfDayCount += 1;
      accountedPresentOrMarked.add(row.userId);
    } else if (row.status === "PENDING") {
      pendingCount += 1;
      accountedPresentOrMarked.add(row.userId);
    } else if (row.status === "ON_LEAVE") {
      accountedPresentOrMarked.add(row.userId);
    }

    const deptId = row.user.departmentId;
    if (deptId && deptStatsMap.has(deptId)) {
      const bucket = deptStatsMap.get(deptId)!;
      if (
        row.status === "PRESENT" ||
        row.status === "HALF_DAY" ||
        row.status === "LATE"
      ) {
        bucket.presentCount += 1;
      }
      if (row.status === "LATE") {
        bucket.lateCount += 1;
      }
    }
  }

  const onLeaveUserIds = new Set<string>();
  for (const leave of summaryDayLeaves) {
    onLeaveUserIds.add(leave.userId);
    const deptId = leave.user.departmentId;
    if (deptId && deptStatsMap.has(deptId)) {
      deptStatsMap.get(deptId)!.onLeaveCount += 1;
    }
  }
  for (const row of summaryDayAttendance) {
    if (row.status === "ON_LEAVE") {
      onLeaveUserIds.add(row.userId);
    }
  }

  const activeStaffIds = new Set(activeStaffUsers.map((u) => u.id));
  let absentCount = 0;
  for (const uid of activeStaffIds) {
    if (!accountedPresentOrMarked.has(uid) && !onLeaveUserIds.has(uid)) {
      absentCount += 1;
    }
  }

  const departmentSummary = departments.map((dept) => {
    const bucket = deptStatsMap.get(dept.id)!;
    const deptAbsent = Math.max(
      0,
      bucket.totalEmployees - bucket.presentCount - bucket.onLeaveCount
    );
    return {
      id: dept.id,
      name: dept.name,
      totalEmployees: bucket.totalEmployees,
      presentCount: bucket.presentCount,
      lateCount: bucket.lateCount,
      onLeaveCount: bucket.onLeaveCount,
      absentCount: deptAbsent,
    };
  });

  return {
    summaryDate: formatDateOnlyIso(summaryDate),
    policy,
    summary: {
      totalStaff: activeStaffUsers.length,
      presentCount: presentCount + halfDayCount,
      strictPresentCount: presentCount,
      lateCount,
      halfDayCount,
      onLeaveCount: onLeaveUserIds.size,
      absentCount,
      pendingCount,
    },
    departmentSummary,
    records,
    departments,
    pagination: {
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(total / query.limit) || 1,
    },
  };
}

export async function getAttendanceById(
  attendanceId: string,
  caller: { id: string; role: Role }
) {
  const [record, auditLogs] = await Promise.all([
    prisma.attendance.findUnique({
      where: { id: attendanceId },
      include: {
        user: {
          select: attendanceUserSelect,
        },
      },
    }),
    prisma.auditLog.findMany({
      where: {
        entityType: "ATTENDANCE",
        entityId: attendanceId,
      },
      include: {
        actor: {
          select: {
            id: true,
            name: true,
            role: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  if (!record) {
    throw new AppError("Attendance record not found.", 404);
  }

  if (caller.role === "EMPLOYEE" && record.userId !== caller.id) {
    throw new AppError("You can only access your own attendance records.", 403);
  }

  if (caller.role === "HR" && record.user.role === "ADMIN") {
    throw new AppError(
      "HR cannot access Administrator attendance records.",
      403
    );
  }

  return {
    attendance: record,
    auditLogs,
  };
}

export async function updateAttendanceRecord(
  attendanceId: string,
  actor: { id: string; role: Role },
  input: UpdateAttendanceInput
) {
  const policy = await getOrCreateAttendancePolicy();

  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.attendance.findUnique({
      where: { id: attendanceId },
      include: {
        user: {
          select: attendanceUserSelect,
        },
      },
    });

    if (!existing) {
      throw new AppError("Attendance record not found.", 404);
    }

    if (actor.role === "HR") {
      if (existing.userId === actor.id) {
        throw new AppError(
          "HR users cannot manually modify their own attendance record.",
          403
        );
      }
      if (existing.user.role === "ADMIN") {
        throw new AppError(
          "HR users cannot modify Administrator attendance records.",
          403
        );
      }
    }

    const nextCheckIn =
      input.checkIn !== undefined
        ? input.checkIn
          ? new Date(input.checkIn)
          : null
        : existing.checkIn;

    const nextCheckOut =
      input.checkOut !== undefined
        ? input.checkOut
          ? new Date(input.checkOut)
          : null
        : existing.checkOut;

    if (nextCheckOut && !nextCheckIn) {
      throw new AppError(
        "Check-out time cannot be saved without a check-in time.",
        400
      );
    }

    if (nextCheckIn && nextCheckOut && nextCheckOut < nextCheckIn) {
      throw new AppError(
        "Check-out time cannot be earlier than check-in time.",
        400
      );
    }

    if (nextCheckIn && nextCheckOut && !policy.allowOvernightShifts) {
      const inDay = getDateOnlyInTimezone(nextCheckIn, policy.timezone);
      const outDay = getDateOnlyInTimezone(nextCheckOut, policy.timezone);
      if (inDay.getTime() !== outDay.getTime()) {
        throw new AppError(
          "Overnight shifts spanning multiple calendar days are disabled by company work policy.",
          400
        );
      }
    }

    const nextWorkingMinutes =
      nextCheckIn && nextCheckOut
        ? calculateWorkingMinutes(nextCheckIn, nextCheckOut, policy.breakMinutes)
        : 0;

    let nextStatus: AttendanceStatus;
    if (input.status !== undefined) {
      nextStatus = input.status;
    } else if (nextCheckIn && nextCheckOut) {
      nextStatus = determineAttendanceStatus(nextWorkingMinutes, {
        initialStatus: determineCheckInStatus(nextCheckIn, policy),
        policy,
      });
    } else if (nextCheckIn) {
      nextStatus = determineCheckInStatus(nextCheckIn, policy);
    } else {
      nextStatus = existing.status;
    }

    const updated = await tx.attendance.update({
      where: { id: existing.id },
      data: {
        checkIn: nextCheckIn,
        checkOut: nextCheckOut,
        workingMinutes: nextWorkingMinutes,
        status: nextStatus,
        notes: input.notes,
      },
      include: {
        user: {
          select: attendanceUserSelect,
        },
      },
    });

    await recordAuditLog(tx, {
      actorId: actor.id,
      targetUserId: existing.userId,
      entityType: "ATTENDANCE",
      entityId: existing.id,
      action:
        existing.status !== updated.status
          ? "ATTENDANCE_STATUS_CHANGED"
          : "ATTENDANCE_MANUAL_UPDATE",
      metadata: {
        date: formatDateOnlyIso(existing.date),
        remarks: input.notes,
        previous: {
          checkIn: existing.checkIn?.toISOString() ?? null,
          checkOut: existing.checkOut?.toISOString() ?? null,
          workingMinutes: existing.workingMinutes,
          status: existing.status,
          notes: existing.notes,
        },
        updated: {
          checkIn: updated.checkIn?.toISOString() ?? null,
          checkOut: updated.checkOut?.toISOString() ?? null,
          workingMinutes: updated.workingMinutes,
          status: updated.status,
          notes: updated.notes,
        },
      },
    });

    const dateIso = formatDateOnlyIso(existing.date);
    await createNotifications(tx, [
      {
        userId: existing.userId,
        title: "Attendance Record Updated",
        message: `Your attendance record for ${dateIso} was updated to ${updated.status} (${updated.workingMinutes} min).`,
        type: "ATTENDANCE_CORRECTED",
        entityType: "ATTENDANCE",
        entityId: updated.id,
        metadata: {
          date: dateIso,
          status: updated.status,
          workingMinutes: updated.workingMinutes,
        },
      },
    ]);

    return updated;
  });

  const targetPath =
    result.user.role === "HR" ? "/hr/my-attendance" : "/employee/attendance";
  dispatchWorkflowEmailsNonBlocking([
    {
      to: result.user.email,
      recipientName: result.user.name,
      subject: `AttendEase — Attendance Record Updated (${formatDateOnlyIso(result.date)})`,
      badgeLabel: "Attendance Updated",
      heading: "Attendance Record Adjusted",
      bodyLines: [
        `An authorized reviewer updated your attendance record for ${formatDateOnlyIso(result.date)}.`,
        `Updated Status: ${result.status} · Net Working Minutes: ${result.workingMinutes} min.`,
      ],
      actionLabel: "View Attendance",
      actionUrl: `${env.FRONTEND_URL}${targetPath}`,
    },
  ]);

  invalidateHrDashboardCache();
  invalidateEmployeeDashboardCache(result.userId);

  return result;
}
