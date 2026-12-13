import type { NextFunction, Request, Response } from "express";
import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/AppError.js";
import { AUTH_COOKIE_NAME, verifyAuthToken } from "../utils/jwt.js";

export const safeUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  departmentId: true,
  department: {
    select: {
      id: true,
      name: true,
    },
  },
  designation: true,
  isActive: true,
  isEmailVerified: true,
  mustChangePassword: true,
  createdAt: true,
  updatedAt: true,
} as const;

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rawToken: unknown = req.cookies?.[AUTH_COOKIE_NAME];

    if (typeof rawToken !== "string" || rawToken.trim().length === 0) {
      throw new AppError("Authentication required. Please sign in.", 401);
    }

    const decoded = verifyAuthToken(rawToken);

    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: {
        ...safeUserSelect,
        tokenVersion: true,
      },
    });

    if (!user) {
      throw new AppError("Authentication failed. User account not found.", 401);
    }

    if (user.tokenVersion !== decoded.tokenVersion) {
      throw new AppError(
        "Session has expired or been invalidated. Please sign in again.",
        401
      );
    }

    if (!user.isActive) {
      throw new AppError(
        "Your account has been deactivated. Contact your administrator.",
        403
      );
    }

    if (!user.isEmailVerified) {
      throw new AppError(
        "Please complete account activation from your invitation link.",
        403
      );
    }

    const { tokenVersion: _tokenVersion, ...safeUser } = user;
    req.user = safeUser;
    next();
  } catch (error) {
    next(error);
  }
}
