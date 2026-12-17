import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import { invalidateAuthUserCache } from "../middleware/authenticate.js";
import { safeUserSelect } from "../middleware/authenticate.js";
import type { SafeUser } from "../types/auth.types.js";
import { AppError } from "../utils/AppError.js";
import {
  generateSecureToken,
  hashPassword,
  hashToken,
  verifyPassword,
} from "../utils/crypto.js";
import { signAuthToken } from "../utils/jwt.js";
import type {
  LoginInput,
  ResetPasswordInput,
} from "../validators/auth.validator.js";
import {
  ensureEmailConfigured,
  sendPasswordResetEmail,
} from "./email.service.js";

const RESET_TOKEN_EXPIRY_MINUTES = 30;

export interface LoginServiceResult {
  user: SafeUser;
  token: string;
  rememberMe: boolean;
}

export async function loginWithEmailPassword(
  input: LoginInput
): Promise<LoginServiceResult> {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: {
      ...safeUserSelect,
      password: true,
      tokenVersion: true,
    },
  });

  if (!user || !user.password) {
    throw new AppError("Invalid email or password.", 401);
  }

  const isPasswordValid = await verifyPassword(input.password, user.password);
  if (!isPasswordValid) {
    throw new AppError("Invalid email or password.", 401);
  }

  if (!user.isActive) {
    throw new AppError(
      "Your account is inactive. Please contact your administrator.",
      403
    );
  }

  if (!user.isEmailVerified) {
    throw new AppError(
      "Please complete your password setup from your invitation email before signing in.",
      403
    );
  }

  // Always verify against the database role — never trust client-supplied role
  if (user.role !== input.requestedRole) {
    throw new AppError(
      "Selected role does not match your account role.",
      403
    );
  }

  const token = signAuthToken(
    {
      sub: user.id,
      role: user.role,
      tokenVersion: user.tokenVersion,
    },
    input.rememberMe
  );

  const { password: _password, tokenVersion: _tokenVersion, ...safeUser } = user;

  return {
    user: safeUser,
    token,
    rememberMe: input.rememberMe,
  };
}

export async function requestPasswordReset(email: string): Promise<void> {
  ensureEmailConfigured();

  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      name: true,
      email: true,
      password: true,
      isActive: true,
      isEmailVerified: true,
    },
  });

  // Never reveal whether an email address exists in the system
  if (!user || !user.isActive || !user.isEmailVerified || !user.password) {
    return;
  }

  const rawToken = generateSecureToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(
    Date.now() + RESET_TOKEN_EXPIRY_MINUTES * 60 * 1000
  );

  await prisma.$transaction(async (tx) => {
    await tx.passwordResetToken.updateMany({
      where: {
        userId: user.id,
        usedAt: null,
      },
      data: {
        usedAt: new Date(),
      },
    });

    await tx.passwordResetToken.create({
      data: {
        tokenHash,
        expiresAt,
        userId: user.id,
      },
    });
  });

  const resetUrl = `${env.FRONTEND_URL}/reset-password?token=${rawToken}`;

  await sendPasswordResetEmail({
    to: user.email,
    name: user.name,
    resetUrl,
    expiresInMinutes: RESET_TOKEN_EXPIRY_MINUTES,
  });
}

export async function resetPasswordWithToken(
  input: ResetPasswordInput
): Promise<void> {
  const tokenHash = hashToken(input.token);

  const resetRecord = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
          isActive: true,
        },
      },
    },
  });

  if (!resetRecord || resetRecord.usedAt !== null) {
    throw new AppError("Invalid or already used password reset token.", 400);
  }

  if (resetRecord.expiresAt <= new Date()) {
    throw new AppError("Password reset token has expired.", 400);
  }

  if (!resetRecord.user.isActive) {
    throw new AppError(
      "Cannot reset password for an inactive account.",
      403
    );
  }

  const hashedPassword = await hashPassword(input.password);

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: resetRecord.userId },
      data: {
        password: hashedPassword,
        mustChangePassword: false,
        // Increment tokenVersion to invalidate all previously issued sessions
        tokenVersion: { increment: 1 },
      },
    });

    await tx.passwordResetToken.update({
      where: { id: resetRecord.id },
      data: {
        usedAt: new Date(),
      },
    });
  });

  invalidateAuthUserCache(resetRecord.userId);
}
