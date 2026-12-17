import { prisma } from "../config/prisma.js";
import { safeUserSelect } from "../middleware/authenticate.js";
import { hrDashboardCache } from "../utils/appCaches.js";
import { getOrCreateAttendancePolicy } from "./attendance.service.js";
import {
  addDaysUtc,
  formatDateOnlyIso,
  getDateOnlyInTimezone,
} from "../utils/date.js";
import type { ListHrEmployeesQueryInput } from "../validators/hr.validator.js";

export async function getHrDashboard(hrUserId: string) {
  const cached = hrDashboardCache.get(hrUserId);
  if (cached) {
    return cached as Awaited<ReturnType<typeof loadHrDashboard>>;
  }

  const data = await loadHrDashboard(hrUserId);
  hrDashboardCache.set(hrUserId, data);
  return data;
}

async function loadHrDashboard(hrUserId: string) {
  const policy = await getOrCreateAttendancePolicy();
  const today = getDateOnlyInTimezone(new Date(), policy.timezone);
  const sevenDaysAgo = addDaysUtc(today, -6);

  const [
    totalEmployees,
    activeEmployees,
    todayEmployeeAttendance,
    onLeaveRows,
    pendingLeaveCount,
    recentCheckIns,
    pendingLeaves,
    departments,
    trendAttendance,
    trendApprovedLeaves,
  ] = await Promise.all([
    prisma.user.count({
      where: { role: "EMPLOYEE" },
    }),
    prisma.user.count({
      where: { role: "EMPLOYEE", isActive: true },
    }),
    prisma.attendance.findMany({
      where: {
        date: today,
        user: { role: "EMPLOYEE" },
        status: { in: ["PRESENT", "HALF_DAY", "LATE"] },
        checkIn: { not: null },
      },
      select: {
        userId: true,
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
        startDate: { lte: today },
        endDate: { gte: today },
        user: { role: "EMPLOYEE" },
      },
      select: { userId: true },
      distinct: ["userId"],
    }),
    prisma.leaveRequest.count({
      where: {
        status: "PENDING",
        userId: { not: hrUserId },
        user: { role: { in: ["EMPLOYEE", "HR"] } },
      },
    }),
    prisma.attendance.findMany({
      where: {
        date: today,
        checkIn: { not: null },
        user: { role: "EMPLOYEE" },
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            designation: true,
            department: {
              select: { id: true, name: true },
            },
          },
        },
      },
      orderBy: { checkIn: "desc" },
      take: 6,
    }),
    prisma.leaveRequest.findMany({
      where: {
        status: "PENDING",
        userId: { not: hrUserId },
        user: { role: { in: ["EMPLOYEE", "HR"] } },
      },
      include: {
        leaveType: {
          select: { id: true, code: true, name: true },
        },
        user: {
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
        },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.department.findMany({
      select: {
        id: true,
        name: true,
        users: {
          where: { role: "EMPLOYEE" },
          select: { id: true, isActive: true },
        },
      },
      orderBy: { name: "asc" },
    }),
    prisma.attendance.findMany({
      where: {
        date: { gte: sevenDaysAgo, lte: today },
        user: { role: "EMPLOYEE" },
        status: { in: ["PRESENT", "HALF_DAY", "LATE"] },
        checkIn: { not: null },
      },
      select: { date: true },
    }),
    prisma.leaveRequest.findMany({
      where: {
        status: "APPROVED",
        startDate: { lte: today },
        endDate: { gte: sevenDaysAgo },
        user: { role: "EMPLOYEE" },
      },
      select: {
        startDate: true,
        endDate: true,
      },
    }),
  ]);

  const presentToday = todayEmployeeAttendance.length;
  const employeesOnLeave = onLeaveRows.length;
  const absentToday = Math.max(
    0,
    activeEmployees - presentToday - employeesOnLeave
  );

  const presentByDept = new Map<string, number>();
  for (const row of todayEmployeeAttendance) {
    const deptId = row.user.departmentId;
    if (deptId) {
      presentByDept.set(deptId, (presentByDept.get(deptId) ?? 0) + 1);
    }
  }

  const departmentSummary = departments
    .map((dept) => ({
      id: dept.id,
      name: dept.name,
      employeeCount: dept.users.length,
      activeCount: dept.users.filter((u) => u.isActive).length,
      presentToday: presentByDept.get(dept.id) ?? 0,
    }))
    .filter((dept) => dept.employeeCount > 0);

  const presentCountByIso = new Map<string, number>();
  for (const row of trendAttendance) {
    const key = formatDateOnlyIso(row.date);
    presentCountByIso.set(key, (presentCountByIso.get(key) ?? 0) + 1);
  }

  const attendanceTrend = Array.from({ length: 7 }, (_, idx) => {
    const dayDate = addDaysUtc(sevenDaysAgo, idx);
    const iso = formatDateOnlyIso(dayDate);
    const leaveCount = trendApprovedLeaves.filter(
      (leave) => leave.startDate <= dayDate && leave.endDate >= dayDate
    ).length;

    return {
      date: iso,
      presentCount: presentCountByIso.get(iso) ?? 0,
      leaveCount,
    };
  });

  return {
    stats: {
      totalEmployees,
      presentToday,
      absentToday,
      pendingLeaveRequests: pendingLeaveCount,
      employeesOnLeave,
    },
    recentCheckIns,
    pendingLeaves,
    departmentSummary,
    attendanceTrend,
  };
}

export async function getHrEmployees(query: ListHrEmployeesQueryInput) {
  const skip = (query.page - 1) * query.limit;

  const where = {
    role: "EMPLOYEE" as const,
    ...(query.departmentId ? { departmentId: query.departmentId } : {}),
    ...(query.isActive !== undefined ? { isActive: query.isActive } : {}),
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

  const [employees, total, departments] = await Promise.all([
    prisma.user.findMany({
      where,
      select: safeUserSelect,
      orderBy: { createdAt: "desc" },
      skip,
      take: query.limit,
    }),
    prisma.user.count({ where }),
    prisma.department.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return {
    employees,
    departments,
    pagination: {
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(total / query.limit) || 1,
    },
  };
}
