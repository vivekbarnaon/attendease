import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import type { LeaveType, Prisma, Role } from "../generated/prisma/client.js";
import { TtlCache } from "../utils/memoryCache.js";
import {
  invalidateEmployeeDashboardCache,
  invalidateHrDashboardCache,
} from "../utils/appCaches.js";
import { getOrCreateAttendancePolicy } from "./attendance.service.js";
import { recordAuditLog } from "./audit.service.js";
import { dispatchWorkflowEmailsNonBlocking } from "./email.service.js";
import { createNotifications } from "./notification.service.js";
import { AppError } from "../utils/AppError.js";
import {
  countInclusiveDays,
  formatDateOnlyIso,
  getDateOnlyInTimezone,
  parseDateOnly,
} from "../utils/date.js";
import type {
  ApplyLeaveInput,
  CreateLeaveTypeInput,
  ListMyLeavesQueryInput,
  ListWorkforceLeavesQueryInput,
  UpdateLeaveTypeInput,
} from "../validators/leave.validator.js";

const leaveUserSelect = {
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

const leaveTypeSelect = {
  id: true,
  code: true,
  name: true,
  description: true,
  defaultAllocation: true,
  allowNegativeBalance: true,
  isActive: true,
} as const;

const DEFAULT_LEAVE_TYPES = [
  {
    code: "ANNUAL",
    name: "Annual Leave",
    description: "Paid annual vacation and earned time off",
    defaultAllocation: 18,
    allowNegativeBalance: false,
  },
  {
    code: "SICK",
    name: "Sick Leave",
    description: "Medical, illness, and recovery leave",
    defaultAllocation: 10,
    allowNegativeBalance: false,
  },
  {
    code: "CASUAL",
    name: "Casual Leave",
    description: "Short-notice personal or urgent time off",
    defaultAllocation: 8,
    allowNegativeBalance: false,
  },
  {
    code: "UNPAID",
    name: "Unpaid Leave",
    description: "Leave without pay when paid balances are exhausted",
    defaultAllocation: 0,
    allowNegativeBalance: true,
  },
] as const;

type DbClient = Prisma.TransactionClient | typeof prisma;

export async function ensureLeaveTypesSeeded(db: DbClient) {
  const count = await db.leaveType.count();
  if (count > 0) return;

  await db.leaveType.createMany({
    data: DEFAULT_LEAVE_TYPES.map((item) => ({
      code: item.code,
      name: item.name,
      description: item.description,
      defaultAllocation: item.defaultAllocation,
      allowNegativeBalance: item.allowNegativeBalance,
      isActive: true,
    })),
    skipDuplicates: true,
  });
}

export async function ensureUserYearBalances(
  db: DbClient,
  userId: string,
  year: number
) {
  await ensureLeaveTypesSeeded(db);

  const activeTypes = await db.leaveType.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
  });

  if (activeTypes.length > 0) {
    await db.leaveBalance.createMany({
      data: activeTypes.map((lt) => ({
        userId,
        leaveTypeId: lt.id,
        year,
        allocatedDays: lt.defaultAllocation,
        usedDays: 0,
        remainingDays: lt.defaultAllocation,
      })),
      skipDuplicates: true,
    });
  }

  return db.leaveBalance.findMany({
    where: { userId, year },
    include: {
      leaveType: {
        select: leaveTypeSelect,
      },
    },
    orderBy: {
      leaveType: { name: "asc" },
    },
  });
}

async function ensureSingleLeaveBalance(
  db: DbClient,
  userId: string,
  leaveTypeId: string,
  year: number
) {
  const existing = await db.leaveBalance.findUnique({
    where: {
      userId_leaveTypeId_year: {
        userId,
        leaveTypeId,
        year,
      },
    },
    include: {
      leaveType: {
        select: leaveTypeSelect,
      },
    },
  });

  if (existing) return existing;

  const leaveType = await db.leaveType.findUnique({
    where: { id: leaveTypeId },
  });

  if (!leaveType) {
    throw new AppError("Leave type not found.", 404);
  }

  await db.leaveBalance.createMany({
    data: [
      {
        userId,
        leaveTypeId,
        year,
        allocatedDays: leaveType.defaultAllocation,
        usedDays: 0,
        remainingDays: leaveType.defaultAllocation,
      },
    ],
    skipDuplicates: true,
  });

  return db.leaveBalance.findUniqueOrThrow({
    where: {
      userId_leaveTypeId_year: {
        userId,
        leaveTypeId,
        year,
      },
    },
    include: {
      leaveType: {
        select: leaveTypeSelect,
      },
    },
  });
}

const leaveTypesCache = new TtlCache<LeaveType[]>(
  5 * 60 * 1000,
  10,
  "leave_types"
);

export function invalidateLeaveTypesCache(): void {
  leaveTypesCache.clear();
}

export async function listLeaveTypes(includeInactive = false) {
  const cacheKey = includeInactive ? "all" : "active";
  const cached = leaveTypesCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  await ensureLeaveTypesSeeded(prisma);

  const rows = await prisma.leaveType.findMany({
    where: includeInactive ? undefined : { isActive: true },
    orderBy: [{ isActive: "desc" }, { name: "asc" }],
  });

  leaveTypesCache.set(cacheKey, rows);
  return rows;
}

export async function createLeaveTypePolicy(
  actorId: string,
  input: CreateLeaveTypeInput
) {
  await ensureLeaveTypesSeeded(prisma);

  const normalizedCode =
    input.code ??
    input.name
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 24);

  const duplicate = await prisma.leaveType.findFirst({
    where: {
      OR: [
        { code: normalizedCode },
        { name: { equals: input.name, mode: "insensitive" } },
      ],
    },
    select: { id: true },
  });

  if (duplicate) {
    throw new AppError(
      "A leave type with this name or code already exists.",
      409
    );
  }

  const createdLeaveType = await prisma.$transaction(async (tx) => {
    const created = await tx.leaveType.create({
      data: {
        code: normalizedCode,
        name: input.name,
        description: input.description ?? null,
        defaultAllocation: input.defaultAllocation,
        allowNegativeBalance: input.allowNegativeBalance,
        isActive: input.isActive,
      },
    });

    await recordAuditLog(tx, {
      actorId,
      entityType: "LEAVE_POLICY",
      entityId: created.id,
      action: "LEAVE_POLICY_CREATED",
      metadata: {
        code: created.code,
        name: created.name,
        defaultAllocation: created.defaultAllocation,
        allowNegativeBalance: created.allowNegativeBalance,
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
        title: `New Leave Policy: ${created.name}`,
        message: `Admin configured ${created.name} (${created.defaultAllocation} day(s)/year).`,
        type: "ADMIN_POLICY_UPDATED",
        entityType: "LEAVE_POLICY",
        entityId: created.id,
        metadata: {
          code: created.code,
          defaultAllocation: created.defaultAllocation,
        },
        eventKey: `leave-policy-created:${created.id}`,
      }))
    );

    return created;
  });

  invalidateLeaveTypesCache();
  invalidateEmployeeDashboardCache();
  return createdLeaveType;
}

export async function updateLeaveTypePolicy(
  actorId: string,
  leaveTypeId: string,
  input: UpdateLeaveTypeInput
) {
  const policy = await getOrCreateAttendancePolicy();
  const currentYear = getDateOnlyInTimezone(
    new Date(),
    policy.timezone
  ).getUTCFullYear();

  const updatedLeaveType = await prisma.$transaction(async (tx) => {
    const existing = await tx.leaveType.findUnique({
      where: { id: leaveTypeId },
    });

    if (!existing) {
      throw new AppError("Leave type not found.", 404);
    }

    if (input.name && input.name.toLowerCase() !== existing.name.toLowerCase()) {
      const nameConflict = await tx.leaveType.findFirst({
        where: {
          id: { not: leaveTypeId },
          name: { equals: input.name, mode: "insensitive" },
        },
        select: { id: true },
      });
      if (nameConflict) {
        throw new AppError("Another leave type already uses this name.", 409);
      }
    }

    const updated = await tx.leaveType.update({
      where: { id: leaveTypeId },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        ...(input.defaultAllocation !== undefined
          ? { defaultAllocation: input.defaultAllocation }
          : {}),
        ...(input.allowNegativeBalance !== undefined
          ? { allowNegativeBalance: input.allowNegativeBalance }
          : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
    });

    if (
      input.defaultAllocation !== undefined ||
      input.allowNegativeBalance !== undefined
    ) {
      const yearBalances = await tx.leaveBalance.findMany({
        where: { leaveTypeId, year: currentYear },
      });

      for (const bal of yearBalances) {
        const nextAllocated = updated.defaultAllocation;
        const nextRemaining = updated.allowNegativeBalance
          ? nextAllocated - bal.usedDays
          : Math.max(0, nextAllocated - bal.usedDays);

        await tx.leaveBalance.update({
          where: { id: bal.id },
          data: {
            allocatedDays: nextAllocated,
            remainingDays: nextRemaining,
          },
        });
      }
    }

    await recordAuditLog(tx, {
      actorId,
      entityType: "LEAVE_POLICY",
      entityId: updated.id,
      action: "LEAVE_POLICY_UPDATED",
      metadata: {
        previous: {
          name: existing.name,
          defaultAllocation: existing.defaultAllocation,
          allowNegativeBalance: existing.allowNegativeBalance,
          isActive: existing.isActive,
        },
        updated: {
          name: updated.name,
          defaultAllocation: updated.defaultAllocation,
          allowNegativeBalance: updated.allowNegativeBalance,
          isActive: updated.isActive,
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
        title: `Leave Policy Updated: ${updated.name}`,
        message: `Annual allocation for ${updated.name} is now ${updated.defaultAllocation} day(s)${updated.isActive ? "" : " (currently inactive)"}.`,
        type: "ADMIN_POLICY_UPDATED",
        entityType: "LEAVE_POLICY",
        entityId: updated.id,
        metadata: {
          code: updated.code,
          defaultAllocation: updated.defaultAllocation,
          isActive: updated.isActive,
        },
      }))
    );

    return updated;
  });

  invalidateLeaveTypesCache();
  invalidateHrDashboardCache();
  invalidateEmployeeDashboardCache();
  return updatedLeaveType;
}

export async function getMyLeaveBalances(userId: string) {
  const policy = await getOrCreateAttendancePolicy();
  const currentYear = getDateOnlyInTimezone(
    new Date(),
    policy.timezone
  ).getUTCFullYear();

  const balances = await ensureUserYearBalances(prisma, userId, currentYear);
  return {
    year: currentYear,
    balances,
  };
}

export async function getMyLeaves(
  userId: string,
  query: ListMyLeavesQueryInput
) {
  const policy = await getOrCreateAttendancePolicy();
  const currentYear = getDateOnlyInTimezone(
    new Date(),
    policy.timezone
  ).getUTCFullYear();
  const skip = (query.page - 1) * query.limit;

  const where: Prisma.LeaveRequestWhereInput = {
    userId,
    ...(query.status ? { status: query.status } : {}),
    ...(query.leaveTypeId ? { leaveTypeId: query.leaveTypeId } : {}),
  };

  const [
    balances,
    requests,
    total,
    pendingCount,
    approvedCount,
    rejectedCount,
    cancelledCount,
  ] = await Promise.all([
    ensureUserYearBalances(prisma, userId, currentYear),
    prisma.leaveRequest.findMany({
      where,
      include: {
        leaveType: {
          select: leaveTypeSelect,
        },
        reviewedBy: {
          select: {
            id: true,
            name: true,
            role: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: query.limit,
    }),
    prisma.leaveRequest.count({ where }),
    prisma.leaveRequest.count({ where: { userId, status: "PENDING" } }),
    prisma.leaveRequest.count({ where: { userId, status: "APPROVED" } }),
    prisma.leaveRequest.count({ where: { userId, status: "REJECTED" } }),
    prisma.leaveRequest.count({ where: { userId, status: "CANCELLED" } }),
  ]);

  return {
    year: currentYear,
    balances,
    summary: {
      pendingCount,
      approvedCount,
      rejectedCount,
      cancelledCount,
    },
    requests,
    pagination: {
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(total / query.limit) || 1,
    },
  };
}

export async function applyLeave(userId: string, input: ApplyLeaveInput) {
  const policy = await getOrCreateAttendancePolicy();
  const startDate = parseDateOnly(input.startDate);
  const endDate = parseDateOnly(input.endDate);
  const today = getDateOnlyInTimezone(new Date(), policy.timezone);

  if (endDate < startDate) {
    throw new AppError(
      "End date cannot be earlier than start date.",
      400
    );
  }

  if (startDate < today) {
    throw new AppError(
      "Leave start date cannot be in the past.",
      400
    );
  }

  if (startDate.getUTCFullYear() !== endDate.getUTCFullYear()) {
    throw new AppError(
      "Leave dates cannot span across different calendar years. Please submit separate requests.",
      400
    );
  }

  const totalDays = countInclusiveDays(startDate, endDate);
  if (totalDays > 30) {
    throw new AppError(
      "A single leave application cannot exceed 30 days.",
      400
    );
  }

  const year = startDate.getUTCFullYear();

  const result = await prisma.$transaction(async (tx) => {
    await ensureLeaveTypesSeeded(tx);

    const leaveType = await tx.leaveType.findUnique({
      where: { id: input.leaveTypeId },
    });

    if (!leaveType || !leaveType.isActive) {
      throw new AppError("Selected leave type is unavailable.", 404);
    }

    const [overlap, balance, applicant, activeHrUsers] = await Promise.all([
      tx.leaveRequest.findFirst({
        where: {
          userId,
          status: { in: ["PENDING", "APPROVED"] },
          startDate: { lte: endDate },
          endDate: { gte: startDate },
        },
        select: { id: true },
      }),
      ensureSingleLeaveBalance(tx, userId, leaveType.id, year),
      tx.user.findUnique({
        where: { id: userId },
        select: { id: true, name: true },
      }),
      tx.user.findMany({
        where: {
          role: "HR",
          isActive: true,
          id: { not: userId },
        },
        select: { id: true, name: true, email: true },
      }),
    ]);

    if (overlap) {
      throw new AppError(
        "You already have a pending or approved leave request overlapping these dates.",
        409
      );
    }

    if (!leaveType.allowNegativeBalance && balance.remainingDays < totalDays) {
      throw new AppError(
        `Insufficient ${leaveType.name.toLowerCase()} balance. Available: ${balance.remainingDays} day(s), requested: ${totalDays} day(s).`,
        400
      );
    }

    const created = await tx.leaveRequest.create({
      data: {
        userId,
        leaveTypeId: leaveType.id,
        startDate,
        endDate,
        totalDays,
        reason: input.reason,
        status: "PENDING",
      },
      include: {
        leaveType: {
          select: leaveTypeSelect,
        },
      },
    });

    const startIso = formatDateOnlyIso(startDate);
    const endIso = formatDateOnlyIso(endDate);

    await recordAuditLog(tx, {
      actorId: userId,
      targetUserId: userId,
      entityType: "LEAVE_REQUEST",
      entityId: created.id,
      action: "LEAVE_APPLIED",
      metadata: {
        leaveTypeCode: leaveType.code,
        leaveTypeName: leaveType.name,
        startDate: startIso,
        endDate: endIso,
        totalDays,
      },
    });

    await createNotifications(
      tx,
      activeHrUsers.map((hrUser) => ({
        userId: hrUser.id,
        title: "New Leave Application",
        message: `${applicant?.name ?? "An employee"} requested ${totalDays} day(s) of ${leaveType.name} (${startIso} to ${endIso}).`,
        type: "LEAVE_APPLIED",
        entityType: "LEAVE_REQUEST",
        entityId: created.id,
        metadata: {
          leaveTypeCode: leaveType.code,
          leaveTypeName: leaveType.name,
          startDate: startIso,
          endDate: endIso,
          totalDays,
        },
        eventKey: `leave-applied:${created.id}`,
      }))
    );

    return {
      created,
      applicantName: applicant?.name ?? "An employee",
      leaveTypeName: leaveType.name,
      startIso,
      endIso,
      activeHrUsers,
    };
  });

  dispatchWorkflowEmailsNonBlocking(
    result.activeHrUsers.map((hrUser) => ({
      to: hrUser.email,
      recipientName: hrUser.name,
      subject: `AttendEase — New Leave Request from ${result.applicantName}`,
      badgeLabel: "Leave Request",
      heading: "New Leave Application Submitted",
      bodyLines: [
        `${result.applicantName} submitted a ${result.leaveTypeName} application for ${totalDays} day(s) (${result.startIso} to ${result.endIso}).`,
        "Open HR Leave Management to review and approve or reject this application.",
      ],
      actionLabel: "Review Leave Requests",
      actionUrl: `${env.FRONTEND_URL}/hr/leaves`,
    }))
  );

  invalidateHrDashboardCache();
  invalidateEmployeeDashboardCache(userId);

  return result.created;
}

export async function getWorkforceLeaves(
  query: ListWorkforceLeavesQueryInput,
  callerRole: Role
) {
  await ensureLeaveTypesSeeded(prisma);
  const policy = await getOrCreateAttendancePolicy();
  const today = getDateOnlyInTimezone(new Date(), policy.timezone);
  const currentYear = today.getUTCFullYear();
  const skip = (query.page - 1) * query.limit;

  const allowedRoles: Role[] =
    callerRole === "ADMIN" ? ["EMPLOYEE", "HR", "ADMIN"] : ["EMPLOYEE", "HR"];

  const userScopeWhere: Prisma.UserWhereInput = {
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

  let dateOverlapFilter: Prisma.LeaveRequestWhereInput = {};
  if (query.startDate && query.endDate) {
    const start = parseDateOnly(query.startDate);
    const end = parseDateOnly(query.endDate);
    dateOverlapFilter = {
      startDate: { lte: end },
      endDate: { gte: start },
    };
  } else if (query.startDate) {
    dateOverlapFilter = {
      endDate: { gte: parseDateOnly(query.startDate) },
    };
  } else if (query.endDate) {
    dateOverlapFilter = {
      startDate: { lte: parseDateOnly(query.endDate) },
    };
  }

  const where: Prisma.LeaveRequestWhereInput = {
    user: userScopeWhere,
    ...dateOverlapFilter,
    ...(query.status ? { status: query.status } : {}),
    ...(query.leaveTypeId ? { leaveTypeId: query.leaveTypeId } : {}),
  };

  const baseScopeWhere: Prisma.LeaveRequestWhereInput = {
    user: { role: { in: allowedRoles } },
  };

  const [
    requests,
    total,
    leaveTypes,
    departments,
    pendingCount,
    approvedCount,
    rejectedCount,
    cancelledCount,
    activeOnLeaveRows,
    activeUsersByDept,
    balanceStatsByType,
  ] = await Promise.all([
    prisma.leaveRequest.findMany({
      where,
      include: {
        leaveType: {
          select: leaveTypeSelect,
        },
        user: {
          select: leaveUserSelect,
        },
        reviewedBy: {
          select: {
            id: true,
            name: true,
            role: true,
          },
        },
      },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      skip,
      take: query.limit,
    }),
    prisma.leaveRequest.count({ where }),
    prisma.leaveType.findMany({
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
    }),
    prisma.department.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.leaveRequest.count({ where: { ...baseScopeWhere, status: "PENDING" } }),
    prisma.leaveRequest.count({ where: { ...baseScopeWhere, status: "APPROVED" } }),
    prisma.leaveRequest.count({ where: { ...baseScopeWhere, status: "REJECTED" } }),
    prisma.leaveRequest.count({ where: { ...baseScopeWhere, status: "CANCELLED" } }),
    prisma.leaveRequest.findMany({
      where: {
        ...baseScopeWhere,
        status: "APPROVED",
        startDate: { lte: today },
        endDate: { gte: today },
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
    prisma.user.findMany({
      where: {
        isActive: true,
        role: { in: allowedRoles },
      },
      select: {
        id: true,
        departmentId: true,
      },
    }),
    prisma.leaveBalance.groupBy({
      by: ["leaveTypeId"],
      where: {
        year: currentYear,
        user: { isActive: true, role: { in: allowedRoles } },
      },
      _sum: {
        allocatedDays: true,
        usedDays: true,
        remainingDays: true,
      },
    }),
  ]);

  const deptMap = new Map<
    string,
    { id: string; name: string; totalEmployees: number; onLeaveToday: number }
  >();

  for (const dept of departments) {
    deptMap.set(dept.id, {
      id: dept.id,
      name: dept.name,
      totalEmployees: 0,
      onLeaveToday: 0,
    });
  }

  for (const u of activeUsersByDept) {
    if (u.departmentId && deptMap.has(u.departmentId)) {
      deptMap.get(u.departmentId)!.totalEmployees += 1;
    }
  }

  for (const row of activeOnLeaveRows) {
    const deptId = row.user.departmentId;
    if (deptId && deptMap.has(deptId)) {
      deptMap.get(deptId)!.onLeaveToday += 1;
    }
  }

  const usageMap = new Map(
    balanceStatsByType.map((item) => [item.leaveTypeId, item._sum])
  );

  const usageByLeaveType = leaveTypes.map((lt) => {
    const agg = usageMap.get(lt.id);
    return {
      leaveTypeId: lt.id,
      code: lt.code,
      name: lt.name,
      allocatedDays: agg?.allocatedDays ?? 0,
      usedDays: agg?.usedDays ?? 0,
      remainingDays: agg?.remainingDays ?? 0,
    };
  });

  return {
    todayDate: formatDateOnlyIso(today),
    summary: {
      pendingCount,
      approvedCount,
      rejectedCount,
      cancelledCount,
      currentlyOnLeaveCount: activeOnLeaveRows.length,
    },
    departmentSummary: Array.from(deptMap.values()),
    usageByLeaveType,
    leaveTypes,
    departments,
    requests,
    pagination: {
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(total / query.limit) || 1,
    },
  };
}

export async function getLeaveById(
  leaveId: string,
  caller: { id: string; role: Role }
) {
  const [leaveRequest, auditLogs] = await Promise.all([
    prisma.leaveRequest.findUnique({
      where: { id: leaveId },
      include: {
        leaveType: {
          select: leaveTypeSelect,
        },
        user: {
          select: leaveUserSelect,
        },
        reviewedBy: {
          select: {
            id: true,
            name: true,
            role: true,
          },
        },
      },
    }),
    prisma.auditLog.findMany({
      where: {
        entityType: "LEAVE_REQUEST",
        entityId: leaveId,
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

  if (!leaveRequest) {
    throw new AppError("Leave application not found.", 404);
  }

  if (caller.role === "EMPLOYEE" && leaveRequest.userId !== caller.id) {
    throw new AppError(
      "You can only access your own leave applications.",
      403
    );
  }

  if (caller.role === "HR" && leaveRequest.user.role === "ADMIN") {
    throw new AppError(
      "HR cannot access Administrator leave records.",
      403
    );
  }

  return {
    leaveRequest,
    auditLogs,
  };
}

export async function approveLeaveRequest(
  reviewerId: string,
  leaveId: string
) {
  const updatedRequest = await prisma.$transaction(async (tx) => {
    const leave = await tx.leaveRequest.findUnique({
      where: { id: leaveId },
      include: {
        leaveType: {
          select: leaveTypeSelect,
        },
        user: {
          select: leaveUserSelect,
        },
      },
    });

    if (!leave) {
      throw new AppError("Leave application not found.", 404);
    }

    if (leave.userId === reviewerId) {
      throw new AppError(
        "You cannot approve your own leave application.",
        403
      );
    }

    if (leave.status !== "PENDING") {
      throw new AppError(
        `This leave request has already been ${leave.status.toLowerCase()}.`,
        409
      );
    }

    const now = new Date();
    const atomicUpdate = await tx.leaveRequest.updateMany({
      where: {
        id: leave.id,
        status: "PENDING",
      },
      data: {
        status: "APPROVED",
        reviewedById: reviewerId,
        reviewedAt: now,
        rejectionReason: null,
      },
    });

    if (atomicUpdate.count === 0) {
      throw new AppError(
        "This leave request has already been processed.",
        409
      );
    }

    const year = leave.startDate.getUTCFullYear();
    const balance = await ensureSingleLeaveBalance(
      tx,
      leave.userId,
      leave.leaveTypeId,
      year
    );

    if (
      !leave.leaveType.allowNegativeBalance &&
      balance.remainingDays < leave.totalDays
    ) {
      throw new AppError(
        `Employee no longer has enough ${leave.leaveType.name.toLowerCase()} balance.`,
        400
      );
    }

    const nextUsed = balance.usedDays + leave.totalDays;
    const nextRemaining = leave.leaveType.allowNegativeBalance
      ? balance.allocatedDays - nextUsed
      : Math.max(0, balance.allocatedDays - nextUsed);

    await tx.leaveBalance.update({
      where: { id: balance.id },
      data: {
        usedDays: nextUsed,
        remainingDays: nextRemaining,
      },
    });

    const refreshed = await tx.leaveRequest.findUniqueOrThrow({
      where: { id: leave.id },
      include: {
        leaveType: {
          select: leaveTypeSelect,
        },
        user: {
          select: leaveUserSelect,
        },
        reviewedBy: {
          select: {
            id: true,
            name: true,
            role: true,
          },
        },
      },
    });

    await recordAuditLog(tx, {
      actorId: reviewerId,
      targetUserId: leave.userId,
      entityType: "LEAVE_REQUEST",
      entityId: leave.id,
      action: "LEAVE_APPROVED",
      metadata: {
        leaveTypeCode: leave.leaveType.code,
        totalDays: leave.totalDays,
        previousUsedDays: balance.usedDays,
        updatedUsedDays: nextUsed,
        previousRemainingDays: balance.remainingDays,
        updatedRemainingDays: nextRemaining,
      },
    });

    const startIso = formatDateOnlyIso(leave.startDate);
    const endIso = formatDateOnlyIso(leave.endDate);

    await createNotifications(tx, [
      {
        userId: leave.userId,
        title: "Leave Application Approved",
        message: `Your ${leave.leaveType.name} request (${startIso} to ${endIso}) has been approved.`,
        type: "LEAVE_APPROVED",
        entityType: "LEAVE_REQUEST",
        entityId: leave.id,
        metadata: {
          leaveTypeName: leave.leaveType.name,
          startDate: startIso,
          endDate: endIso,
          totalDays: leave.totalDays,
        },
        eventKey: `leave-reviewed:${leave.id}:APPROVED`,
      },
    ]);

    return refreshed;
  });

  const targetPath =
    updatedRequest.user.role === "HR" ? "/hr/my-leave" : "/employee/leave";
  dispatchWorkflowEmailsNonBlocking([
    {
      to: updatedRequest.user.email,
      recipientName: updatedRequest.user.name,
      subject: `AttendEase — Leave Approved (${updatedRequest.leaveType.name})`,
      badgeLabel: "Leave Approved",
      heading: "Your Leave Request Was Approved",
      bodyLines: [
        `Your ${updatedRequest.leaveType.name} request for ${updatedRequest.totalDays} day(s) (${formatDateOnlyIso(updatedRequest.startDate)} to ${formatDateOnlyIso(updatedRequest.endDate)}) has been approved.`,
        "Your updated leave balance is available inside AttendEase.",
      ],
      actionLabel: "View Leave History",
      actionUrl: `${env.FRONTEND_URL}${targetPath}`,
    },
  ]);

  invalidateHrDashboardCache();
  invalidateEmployeeDashboardCache(updatedRequest.userId);

  return updatedRequest;
}

export async function rejectLeaveRequest(
  reviewerId: string,
  leaveId: string,
  rejectionReason: string
) {
  const updatedRequest = await prisma.$transaction(async (tx) => {
    const leave = await tx.leaveRequest.findUnique({
      where: { id: leaveId },
      include: {
        leaveType: {
          select: leaveTypeSelect,
        },
        user: {
          select: leaveUserSelect,
        },
      },
    });

    if (!leave) {
      throw new AppError("Leave application not found.", 404);
    }

    if (leave.userId === reviewerId) {
      throw new AppError(
        "You cannot reject your own leave application.",
        403
      );
    }

    if (leave.status !== "PENDING") {
      throw new AppError(
        `This leave request has already been ${leave.status.toLowerCase()}.`,
        409
      );
    }

    const now = new Date();
    const atomicUpdate = await tx.leaveRequest.updateMany({
      where: {
        id: leave.id,
        status: "PENDING",
      },
      data: {
        status: "REJECTED",
        reviewedById: reviewerId,
        reviewedAt: now,
        rejectionReason,
      },
    });

    if (atomicUpdate.count === 0) {
      throw new AppError(
        "This leave request has already been processed.",
        409
      );
    }

    const refreshed = await tx.leaveRequest.findUniqueOrThrow({
      where: { id: leave.id },
      include: {
        leaveType: {
          select: leaveTypeSelect,
        },
        user: {
          select: leaveUserSelect,
        },
        reviewedBy: {
          select: {
            id: true,
            name: true,
            role: true,
          },
        },
      },
    });

    await recordAuditLog(tx, {
      actorId: reviewerId,
      targetUserId: leave.userId,
      entityType: "LEAVE_REQUEST",
      entityId: leave.id,
      action: "LEAVE_REJECTED",
      metadata: {
        leaveTypeCode: leave.leaveType.code,
        totalDays: leave.totalDays,
        rejectionReason,
      },
    });

    const startIso = formatDateOnlyIso(leave.startDate);
    const endIso = formatDateOnlyIso(leave.endDate);

    await createNotifications(tx, [
      {
        userId: leave.userId,
        title: "Leave Application Rejected",
        message: `Your ${leave.leaveType.name} request (${startIso} to ${endIso}) was rejected: ${rejectionReason}`,
        type: "LEAVE_REJECTED",
        entityType: "LEAVE_REQUEST",
        entityId: leave.id,
        metadata: {
          leaveTypeName: leave.leaveType.name,
          startDate: startIso,
          endDate: endIso,
          rejectionReason,
        },
        eventKey: `leave-reviewed:${leave.id}:REJECTED`,
      },
    ]);

    return refreshed;
  });

  const targetPath =
    updatedRequest.user.role === "HR" ? "/hr/my-leave" : "/employee/leave";
  dispatchWorkflowEmailsNonBlocking([
    {
      to: updatedRequest.user.email,
      recipientName: updatedRequest.user.name,
      subject: `AttendEase — Leave Request Rejected (${updatedRequest.leaveType.name})`,
      badgeLabel: "Leave Rejected",
      heading: "Update on Your Leave Application",
      bodyLines: [
        `Your ${updatedRequest.leaveType.name} request (${formatDateOnlyIso(updatedRequest.startDate)} to ${formatDateOnlyIso(updatedRequest.endDate)}) was declined by HR.`,
        `Reason: ${rejectionReason}`,
      ],
      actionLabel: "View Leave History",
      actionUrl: `${env.FRONTEND_URL}${targetPath}`,
    },
  ]);

  invalidateHrDashboardCache();
  invalidateEmployeeDashboardCache(updatedRequest.userId);

  return updatedRequest;
}

export async function cancelLeaveRequest(actorId: string, leaveId: string) {
  const policy = await getOrCreateAttendancePolicy();
  const today = getDateOnlyInTimezone(new Date(), policy.timezone);

  const result = await prisma.$transaction(async (tx) => {
    const leave = await tx.leaveRequest.findUnique({
      where: { id: leaveId },
      include: {
        leaveType: {
          select: leaveTypeSelect,
        },
        user: {
          select: leaveUserSelect,
        },
      },
    });

    if (!leave) {
      throw new AppError("Leave application not found.", 404);
    }

    if (leave.userId !== actorId) {
      throw new AppError(
        "You can only cancel your own leave application.",
        403
      );
    }

    if (leave.status !== "PENDING" && leave.status !== "APPROVED") {
      throw new AppError(
        `This leave request is already ${leave.status.toLowerCase()} and cannot be cancelled.`,
        409
      );
    }

    if (leave.status === "APPROVED" && leave.endDate < today) {
      throw new AppError(
        "Completed past leave requests cannot be cancelled.",
        400
      );
    }

    const previousStatus = leave.status;
    const now = new Date();

    const atomicUpdate = await tx.leaveRequest.updateMany({
      where: {
        id: leave.id,
        status: previousStatus,
      },
      data: {
        status: "CANCELLED",
        cancelledAt: now,
      },
    });

    if (atomicUpdate.count === 0) {
      throw new AppError(
        "This leave request was already modified. Please refresh and try again.",
        409
      );
    }

    let balanceRestored = false;
    let restoredRemainingDays: number | undefined;

    if (previousStatus === "APPROVED") {
      const year = leave.startDate.getUTCFullYear();
      const balance = await ensureSingleLeaveBalance(
        tx,
        leave.userId,
        leave.leaveTypeId,
        year
      );

      const nextUsed = Math.max(0, balance.usedDays - leave.totalDays);
      const nextRemaining = leave.leaveType.allowNegativeBalance
        ? balance.allocatedDays - nextUsed
        : Math.max(0, balance.allocatedDays - nextUsed);

      await tx.leaveBalance.update({
        where: { id: balance.id },
        data: {
          usedDays: nextUsed,
          remainingDays: nextRemaining,
        },
      });

      balanceRestored = true;
      restoredRemainingDays = nextRemaining;
    }

    const updatedRequest = await tx.leaveRequest.findUniqueOrThrow({
      where: { id: leave.id },
      include: {
        leaveType: {
          select: leaveTypeSelect,
        },
        user: {
          select: leaveUserSelect,
        },
        reviewedBy: {
          select: {
            id: true,
            name: true,
            role: true,
          },
        },
      },
    });

    const startIso = formatDateOnlyIso(leave.startDate);
    const endIso = formatDateOnlyIso(leave.endDate);

    await recordAuditLog(tx, {
      actorId,
      targetUserId: leave.userId,
      entityType: "LEAVE_REQUEST",
      entityId: leave.id,
      action: "LEAVE_CANCELLED",
      metadata: {
        previousStatus,
        leaveTypeCode: leave.leaveType.code,
        totalDays: leave.totalDays,
        balanceRestored,
        ...(restoredRemainingDays !== undefined
          ? { restoredRemainingDays }
          : {}),
      },
    });

    const activeHrUsers = await tx.user.findMany({
      where: {
        role: "HR",
        isActive: true,
        id: { not: actorId },
      },
      select: { id: true, name: true, email: true },
    });

    await createNotifications(
      tx,
      activeHrUsers.map((hrUser) => ({
        userId: hrUser.id,
        title: "Leave Application Cancelled",
        message: `${leave.user.name} cancelled their ${leave.leaveType.name} request (${startIso} to ${endIso}).`,
        type: "LEAVE_CANCELLED",
        entityType: "LEAVE_REQUEST",
        entityId: leave.id,
        metadata: {
          leaveTypeName: leave.leaveType.name,
          startDate: startIso,
          endDate: endIso,
          balanceRestored,
        },
        eventKey: `leave-cancelled:${leave.id}`,
      }))
    );

    return {
      updatedRequest,
      activeHrUsers,
      startIso,
      endIso,
    };
  });

  dispatchWorkflowEmailsNonBlocking(
    result.activeHrUsers.map((hrUser) => ({
      to: hrUser.email,
      recipientName: hrUser.name,
      subject: `AttendEase — Leave Cancelled by ${result.updatedRequest.user.name}`,
      badgeLabel: "Leave Cancelled",
      heading: "Leave Application Cancelled",
      bodyLines: [
        `${result.updatedRequest.user.name} cancelled their ${result.updatedRequest.leaveType.name} request (${result.startIso} to ${result.endIso}).`,
      ],
      actionLabel: "View Leave Queue",
      actionUrl: `${env.FRONTEND_URL}/hr/leaves`,
    }))
  );

  invalidateHrDashboardCache();
  invalidateEmployeeDashboardCache(result.updatedRequest.userId);

  return result.updatedRequest;
}
