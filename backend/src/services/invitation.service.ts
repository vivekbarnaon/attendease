import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import { logger } from "../config/logger.js";
import {
  invalidateAuthUserCache,
  safeUserSelect,
} from "../middleware/authenticate.js";
import type { SafeUser } from "../types/auth.types.js";
import { AppError } from "../utils/AppError.js";
import {
  adminOverviewCache,
  invalidateAdminOverviewCache,
  invalidateHrDashboardCache,
} from "../utils/appCaches.js";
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
import { recordAuditLog } from "./audit.service.js";
import {
  dispatchWorkflowEmailsNonBlocking,
  ensureEmailConfigured,
  sendInvitationEmail,
} from "./email.service.js";
import { createNotifications } from "./notification.service.js";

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

    const otherAdmins = await tx.user.findMany({
      where: {
        role: "ADMIN",
        isActive: true,
        id: { not: adminId },
      },
      select: { id: true },
    });

    await createNotifications(tx, [
      {
        userId: user.id,
        title: "Account Invitation Created",
        message: `Welcome to AttendEase! Your ${input.role} account for ${departmentRecord.name} has been created. Complete setup from your invitation email.`,
        type: "USER_INVITED",
        entityType: "USER",
        entityId: user.id,
        metadata: {
          role: user.role,
          departmentName: departmentRecord.name,
          designation: input.designation,
        },
        eventKey: `user-invited-welcome:${user.id}`,
      },
      ...otherAdmins.map((admin) => ({
        userId: admin.id,
        title: "New Staff Invitation Sent",
        message: `${user.name} (${user.role}) was invited to join ${departmentRecord.name}.`,
        type: "USER_INVITED" as const,
        entityType: "USER",
        entityId: user.id,
        metadata: {
          role: user.role,
          departmentName: departmentRecord.name,
        },
        eventKey: `user-invited-admin:${user.id}`,
      })),
    ]);

    await recordAuditLog(tx, {
      actorId: adminId,
      targetUserId: user.id,
      entityType: "USER",
      entityId: user.id,
      action: "USER_INVITED",
      metadata: {
        role: user.role,
        departmentName: departmentRecord.name,
        designation: input.designation,
      },
    });

    return {
      createdUser: user,
      departmentName: departmentRecord.name,
    };
  });

  const inviteUrl = `${env.FRONTEND_URL}/accept-invitation?token=${rawToken}`;

  invalidateAdminOverviewCache();
  invalidateHrDashboardCache();

  void sendInvitationEmail({
    to: createdUser.email,
    name: createdUser.name,
    role: createdUser.role,
    departmentName,
    designation: input.designation,
    inviteUrl,
    expiresInHours: INVITATION_EXPIRY_HOURS,
  }).catch((error: unknown) => {
    logger.error(
      {
        err: error,
        userId: createdUser.id,
        email: createdUser.email,
      },
      "Failed to deliver invitation email asynchronously"
    );
  });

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

    const notificationsToCreate = [
      {
        userId: user.id,
        title: "Account Activated",
        message: `Welcome ${user.name}! Your AttendEase account is now verified and active.`,
        type: "ACCOUNT_STATUS_CHANGED" as const,
        entityType: "USER",
        entityId: user.id,
        metadata: {
          isActive: true,
          role: user.role,
        },
        eventKey: `invite-accepted-self:${invitation.id}`,
      },
      ...(invitation.invitedById
        ? [
            {
              userId: invitation.invitedById,
              title: "Invitation Accepted",
              message: `${user.name} (${user.role}) accepted their invitation and activated their account.`,
              type: "USER_INVITED" as const,
              entityType: "USER",
              entityId: user.id,
              metadata: {
                role: user.role,
              },
              eventKey: `invite-accepted-admin:${invitation.id}`,
            },
          ]
        : []),
    ];

    await createNotifications(tx, notificationsToCreate);

    return user;
  });

  invalidateAuthUserCache(invitation.userId);
  invalidateAdminOverviewCache();
  invalidateHrDashboardCache();

  dispatchWorkflowEmailsNonBlocking([
    {
      to: activatedUser.email,
      recipientName: activatedUser.name,
      subject: "AttendEase — Your Account Is Now Active",
      badgeLabel: "Account Active",
      heading: "Your AttendEase Account Is Ready",
      bodyLines: [
        `Your account (${activatedUser.role}) has been verified and activated successfully.`,
        "You can now sign in to track daily attendance, working hours, and leave requests.",
      ],
      actionLabel: "Sign In to AttendEase",
      actionUrl: `${env.FRONTEND_URL}/login`,
    },
  ]);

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
    select: { id: true, isActive: true },
  });

  if (!existingUser) {
    throw new AppError("User not found.", 404);
  }

  const updatedUser = await prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id: targetUserId },
      data: {
        isActive,
        // Invalidate existing sessions immediately if account is deactivated
        ...(isActive ? {} : { tokenVersion: { increment: 1 } }),
      },
      select: safeUserSelect,
    });

    await createNotifications(tx, [
      {
        userId: user.id,
        title: isActive ? "Account Activated" : "Account Deactivated",
        message: isActive
          ? "An administrator activated your AttendEase workspace account."
          : "An administrator temporarily deactivated your AttendEase workspace account.",
        type: "ACCOUNT_STATUS_CHANGED",
        entityType: "USER",
        entityId: user.id,
        metadata: {
          previousIsActive: existingUser.isActive,
          isActive,
        },
      },
    ]);

    await recordAuditLog(tx, {
      actorId: adminId,
      targetUserId: user.id,
      entityType: "USER",
      entityId: user.id,
      action: isActive ? "USER_ACCOUNT_ACTIVATED" : "USER_ACCOUNT_DEACTIVATED",
      metadata: {
        previousIsActive: existingUser.isActive,
        isActive,
      },
    });

    return user;
  });

  invalidateAuthUserCache(targetUserId);
  invalidateAdminOverviewCache();
  invalidateHrDashboardCache();

  dispatchWorkflowEmailsNonBlocking([
    {
      to: updatedUser.email,
      recipientName: updatedUser.name,
      subject: isActive
        ? "AttendEase — Your Account Has Been Activated"
        : "AttendEase — Your Account Has Been Deactivated",
      badgeLabel: isActive ? "Account Activated" : "Account Deactivated",
      heading: isActive ? "Account Activated" : "Account Deactivated",
      bodyLines: isActive
        ? [
            "An administrator has reactivated your AttendEase account.",
            "You can sign in again to access your workspace.",
          ]
        : [
            "An administrator has deactivated your AttendEase workspace account.",
            "If you believe this was unintentional, please contact your HR or system administrator.",
          ],
      ...(isActive
        ? {
            actionLabel: "Sign In to AttendEase",
            actionUrl: `${env.FRONTEND_URL}/login`,
          }
        : {}),
    },
  ]);

  return updatedUser;
}

export async function getAdminOverview() {
  const cached = adminOverviewCache.get("overview");
  if (cached) {
    return cached as Awaited<ReturnType<typeof loadAdminOverview>>;
  }

  const data = await loadAdminOverview();
  adminOverviewCache.set("overview", data);
  return data;
}

async function loadAdminOverview() {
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
