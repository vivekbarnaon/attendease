import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import { safeUserSelect } from "../middleware/authenticate.js";
import type { SafeUser } from "../types/auth.types.js";
import { AppError } from "../utils/AppError.js";
import {
  generateSecureToken,
  hashPassword,
  hashToken,
} from "../utils/crypto.js";
import type {
  CreateInvitedUserInput,
  ListUsersQueryInput,
} from "../validators/admin.validator.js";
import type { AcceptInvitationInput } from "../validators/auth.validator.js";
import {
  ensureEmailConfigured,
  sendInvitationEmail,
} from "./email.service.js";

const INVITATION_EXPIRY_HOURS = 48;

export async function createInvitedUser(
  adminId: string,
  input: CreateInvitedUserInput
): Promise<SafeUser> {
  ensureEmailConfigured();

  const existingUser = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });

  if (existingUser) {
    throw new AppError("A user with this email already exists.", 409);
  }

  const rawToken = generateSecureToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(
    Date.now() + INVITATION_EXPIRY_HOURS * 60 * 60 * 1000
  );

  const { createdUser, departmentName } = await prisma.$transaction(async (tx) => {
    let departmentRecord: { id: string; name: string } | null = null;

    if (input.departmentId) {
      departmentRecord = await tx.department.findUnique({
        where: { id: input.departmentId },
        select: { id: true, name: true },
      });

      if (!departmentRecord) {
        throw new AppError("Selected department was not found.", 404);
      }
    } else if (input.department) {
      departmentRecord = await tx.department.findFirst({
        where: {
          name: {
            equals: input.department,
            mode: "insensitive",
          },
        },
        select: { id: true, name: true },
      });

      if (!departmentRecord) {
        departmentRecord = await tx.department.create({
          data: {
            name: input.department,
          },
          select: { id: true, name: true },
        });
      }
    }

    if (!departmentRecord) {
      throw new AppError("Department is required.", 400);
    }

    const user = await tx.user.create({
      data: {
        name: input.name,
        email: input.email,
        password: null,
        role: input.role,
        departmentId: departmentRecord.id,
        designation: input.designation,
        isActive: false,
        isEmailVerified: false,
        mustChangePassword: true,
      },
      select: safeUserSelect,
    });

    await tx.invitation.create({
      data: {
        tokenHash,
        status: "PENDING",
        expiresAt,
        userId: user.id,
        invitedById: adminId,
      },
    });

    return {
      createdUser: user,
      departmentName: departmentRecord.name,
    };
  });

  const inviteUrl = `${env.FRONTEND_URL}/accept-invitation?token=${rawToken}`;

  try {
    await sendInvitationEmail({
      to: createdUser.email,
      name: createdUser.name,
      role: createdUser.role,
      departmentName,
      designation: input.designation,
      inviteUrl,
      expiresInHours: INVITATION_EXPIRY_HOURS,
    });
  } catch (error) {
    // Compensating cleanup so failed SMTP delivery never leaves an uninvited user
    await prisma.user.delete({ where: { id: createdUser.id } }).catch(() => {});
    throw error;
  }

  return createdUser;
}

export async function acceptInvitation(
  input: AcceptInvitationInput
): Promise<SafeUser> {
  const tokenHash = hashToken(input.token);

  const invitation = await prisma.invitation.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
        },
      },
    },
  });

  if (!invitation || invitation.status !== "PENDING") {
    throw new AppError("Invalid or already used invitation token.", 400);
  }

  if (invitation.expiresAt <= new Date()) {
    await prisma.invitation.update({
      where: { id: invitation.id },
      data: { status: "EXPIRED" },
    });
    throw new AppError("Invitation link has expired.", 400);
  }

  const hashedPassword = await hashPassword(input.password);

  const activatedUser = await prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id: invitation.userId },
      data: {
        password: hashedPassword,
        isActive: true,
        isEmailVerified: true,
        mustChangePassword: false,
        tokenVersion: { increment: 1 },
      },
      select: safeUserSelect,
    });

    await tx.invitation.update({
      where: { id: invitation.id },
      data: {
        status: "ACCEPTED",
        acceptedAt: new Date(),
      },
    });

    return user;
  });

  return activatedUser;
}

export async function listUsers(query: ListUsersQueryInput) {
  const skip = (query.page - 1) * query.limit;

  const where = {
    ...(query.role ? { role: query.role } : {}),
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

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: safeUserSelect,
      orderBy: { createdAt: "desc" },
      skip,
      take: query.limit,
    }),
    prisma.user.count({ where }),
  ]);

  return {
    users,
    pagination: {
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(total / query.limit) || 1,
    },
  };
}

export async function updateUserStatus(
  adminId: string,
  targetUserId: string,
  isActive: boolean
): Promise<SafeUser> {
  if (adminId === targetUserId && !isActive) {
    throw new AppError("You cannot deactivate your own Admin account.", 400);
  }

  const existingUser = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { id: true },
  });

  if (!existingUser) {
    throw new AppError("User not found.", 404);
  }

  const updatedUser = await prisma.user.update({
    where: { id: targetUserId },
    data: {
      isActive,
      // Invalidate existing sessions immediately if account is deactivated
      ...(isActive ? {} : { tokenVersion: { increment: 1 } }),
    },
    select: safeUserSelect,
  });

  return updatedUser;
}

export async function getAdminOverview() {
  const [
    totalEmployees,
    totalHr,
    activeUsers,
    inactiveUsers,
    recentUsers,
    departments,
    recentActivity,
  ] = await Promise.all([
    prisma.user.count({ where: { role: "EMPLOYEE" } }),
    prisma.user.count({ where: { role: "HR" } }),
    prisma.user.count({ where: { isActive: true } }),
    prisma.user.count({ where: { isActive: false } }),
    prisma.user.findMany({
      select: safeUserSelect,
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.department.findMany({
      select: {
        id: true,
        name: true,
        _count: {
          select: {
            users: true,
          },
        },
      },
      orderBy: {
        users: {
          _count: "desc",
        },
      },
    }),
    prisma.invitation.findMany({
      orderBy: { updatedAt: "desc" },
      take: 6,
      select: {
        id: true,
        status: true,
        createdAt: true,
        acceptedAt: true,
        expiresAt: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
      },
    }),
  ]);

  return {
    stats: {
      totalEmployees,
      totalHr,
      activeUsers,
      inactiveUsers,
    },
    recentUsers,
    departments: departments.map((dept) => ({
      id: dept.id,
      name: dept.name,
      userCount: dept._count.users,
    })),
    recentActivity,
  };
}
