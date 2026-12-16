import { prisma } from "../config/prisma.js";
import type { AttendanceStatus } from "../generated/prisma/enums.js";
import { AppError } from "../utils/AppError.js";
import {
  calculateWorkingMinutes,
  determineAttendanceStatus,
  getTodayDateOnly,
  parseDateOnly,
} from "../utils/date.js";
import type {
  ListMyAttendanceQueryInput,
  ListWorkforceAttendanceQueryInput,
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

export async function checkInUser(userId: string) {
  const today = getTodayDateOnly();

  const approvedLeave = await prisma.leaveRequest.findFirst({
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

  const existing = await prisma.attendance.findUnique({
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

  const now = new Date();

  if (existing) {
    return prisma.attendance.update({
      where: { id: existing.id },
      data: {
        checkIn: now,
        status: "PRESENT",
      },
    });
  }

  return prisma.attendance.create({
    data: {
      userId,
      date: today,
      checkIn: now,
      status: "PRESENT",
      workingMinutes: 0,
    },
  });
}

export async function checkOutUser(userId: string) {
  const today = getTodayDateOnly();

  const record = await prisma.attendance.findUnique({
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

  const now = new Date();
  const workingMinutes = calculateWorkingMinutes(record.checkIn, now);
  const status: AttendanceStatus = determineAttendanceStatus(workingMinutes);

  return prisma.attendance.update({
    where: { id: record.id },
    data: {
      checkOut: now,
      workingMinutes,
      status,
    },
  });
}

export async function getMyAttendance(
  userId: string,
  query: ListMyAttendanceQueryInput
) {
  const today = getTodayDateOnly();
  const skip = (query.page - 1) * query.limit;

  let dateFilter: Date | { gte: Date; lt: Date } | undefined;
  if (query.date) {
    dateFilter = parseDateOnly(query.date);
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
  query: ListWorkforceAttendanceQueryInput
) {
  const skip = (query.page - 1) * query.limit;

  const userWhere = {
    role: { in: ["EMPLOYEE" as const, "HR" as const] },
    ...(query.departmentId ? { departmentId: query.departmentId } : {}),
    ...(query.search
      ? {
          OR: [
            {
              name: {
                contains: query.search,
                mode: "insensitive" as const,
              },
            },
            {
              email: {
                contains: query.search,
                mode: "insensitive" as const,
              },
            },
          ],
        }
      : {}),
  };

  const where = {
    user: userWhere,
    ...(query.date ? { date: parseDateOnly(query.date) } : {}),
    ...(query.status ? { status: query.status } : {}),
  };

  const [records, total, departments] = await Promise.all([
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
  ]);

  return {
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
