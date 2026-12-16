import { prisma } from "../config/prisma.js";
import type { LeaveType, Prisma } from "../generated/prisma/client.js";
import { AppError } from "../utils/AppError.js";
import {
  countInclusiveDays,
  getTodayDateOnly,
  parseDateOnly,
} from "../utils/date.js";
import type {
  ApplyLeaveInput,
  ListMyLeavesQueryInput,
  ListWorkforceLeavesQueryInput,
  ReviewLeaveInput,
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

type DbClient = Prisma.TransactionClient | typeof prisma;

async function ensureLeaveBalance(
  db: DbClient,
  userId: string,
  year: number
) {
  const existing = await db.leaveBalance.findUnique({
    where: {
      userId_year: {
        userId,
        year,
      },
    },
  });

  if (existing) return existing;

  return db.leaveBalance.create({
    data: {
      userId,
      year,
    },
  });
}

function getBalanceBucket(
  balance: {
    annualTotal: number;
    annualUsed: number;
    sickTotal: number;
    sickUsed: number;
    casualTotal: number;
    casualUsed: number;
  },
  leaveType: LeaveType
) {
  if (leaveType === "ANNUAL") {
    return {
      total: balance.annualTotal,
      used: balance.annualUsed,
      remaining: Math.max(0, balance.annualTotal - balance.annualUsed),
    };
  }
  if (leaveType === "SICK") {
    return {
      total: balance.sickTotal,
      used: balance.sickUsed,
      remaining: Math.max(0, balance.sickTotal - balance.sickUsed),
    };
  }
  return {
    total: balance.casualTotal,
    used: balance.casualUsed,
    remaining: Math.max(0, balance.casualTotal - balance.casualUsed),
  };
}

function formatLeaveBalance(balance: {
  year: number;
  annualTotal: number;
  annualUsed: number;
  sickTotal: number;
  sickUsed: number;
  casualTotal: number;
  casualUsed: number;
}) {
  return {
    year: balance.year,
    annual: getBalanceBucket(balance, "ANNUAL"),
    sick: getBalanceBucket(balance, "SICK"),
    casual: getBalanceBucket(balance, "CASUAL"),
  };
}

export async function getMyLeaves(
  userId: string,
  query: ListMyLeavesQueryInput
) {
  const currentYear = getTodayDateOnly().getUTCFullYear();
  const skip = (query.page - 1) * query.limit;

  const where = {
    userId,
    ...(query.status ? { status: query.status } : {}),
  };

  const [balanceRow, requests, total] = await Promise.all([
    ensureLeaveBalance(prisma, userId, currentYear),
    prisma.leaveRequest.findMany({
      where,
      include: {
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
  ]);

  return {
    balance: formatLeaveBalance(balanceRow),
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
  const startDate = parseDateOnly(input.startDate);
  const endDate = parseDateOnly(input.endDate);
  const today = getTodayDateOnly();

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

  const [overlap, balanceRow] = await Promise.all([
    prisma.leaveRequest.findFirst({
      where: {
        userId,
        status: { in: ["PENDING", "APPROVED"] },
        startDate: { lte: endDate },
        endDate: { gte: startDate },
      },
      select: { id: true },
    }),
    ensureLeaveBalance(prisma, userId, year),
  ]);

  if (overlap) {
    throw new AppError(
      "You already have a pending or approved leave request overlapping these dates.",
      409
    );
  }

  const bucket = getBalanceBucket(balanceRow, input.leaveType);
  if (bucket.remaining < totalDays) {
    throw new AppError(
      `Insufficient ${input.leaveType.toLowerCase()} leave balance. Available: ${bucket.remaining} day(s), requested: ${totalDays} day(s).`,
      400
    );
  }

  return prisma.leaveRequest.create({
    data: {
      userId,
      leaveType: input.leaveType,
      startDate,
      endDate,
      totalDays,
      reason: input.reason,
      status: "PENDING",
    },
  });
}

export async function getWorkforceLeaves(query: ListWorkforceLeavesQueryInput) {
  const skip = (query.page - 1) * query.limit;

  const where = {
    user: {
      role: { in: ["EMPLOYEE" as const, "HR" as const] },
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
    },
    ...(query.status ? { status: query.status } : {}),
  };

  const [requests, total] = await Promise.all([
    prisma.leaveRequest.findMany({
      where,
      include: {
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
  ]);

  return {
    requests,
    pagination: {
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(total / query.limit) || 1,
    },
  };
}

export async function reviewLeaveRequest(
  reviewerId: string,
  leaveId: string,
  input: ReviewLeaveInput
) {
  return prisma.$transaction(async (tx) => {
    const leave = await tx.leaveRequest.findUnique({
      where: { id: leaveId },
      include: {
        user: {
          select: leaveUserSelect,
        },
      },
    });

    if (!leave) {
      throw new AppError("Leave application not found.", 404);
    }

    // Strict rule: HR cannot approve or reject their own leave request
    if (leave.userId === reviewerId) {
      throw new AppError(
        "You cannot approve or reject your own leave application.",
        403
      );
    }

    if (leave.status !== "PENDING") {
      throw new AppError(
        `This leave request has already been ${leave.status.toLowerCase()}.`,
        409
      );
    }

    if (input.status === "APPROVED") {
      const year = leave.startDate.getUTCFullYear();
      const balance = await ensureLeaveBalance(tx, leave.userId, year);
      const bucket = getBalanceBucket(balance, leave.leaveType);

      if (bucket.remaining < leave.totalDays) {
        throw new AppError(
          `Employee no longer has enough ${leave.leaveType.toLowerCase()} leave balance.`,
          400
        );
      }

      const usageUpdate =
        leave.leaveType === "ANNUAL"
          ? { annualUsed: { increment: leave.totalDays } }
          : leave.leaveType === "SICK"
            ? { sickUsed: { increment: leave.totalDays } }
            : { casualUsed: { increment: leave.totalDays } };

      await tx.leaveBalance.update({
        where: { id: balance.id },
        data: usageUpdate,
      });
    }

    return tx.leaveRequest.update({
      where: { id: leave.id },
      data: {
        status: input.status,
        reviewedById: reviewerId,
        reviewedAt: new Date(),
        rejectionReason:
          input.status === "REJECTED" ? input.rejectionReason ?? null : null,
      },
      include: {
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
  });
}
