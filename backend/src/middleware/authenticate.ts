import type { NextFunction, Request, Response } from "express";
import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/AppError.js";
import { AUTH_COOKIE_NAME, verifyAuthToken } from "../utils/jwt.js";
import { TtlCache } from "../utils/memoryCache.js";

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

type CachedAuthUser = NonNullable<
  Awaited<ReturnType<typeof fetchAuthUserById>>
>;

const authUserCache = new TtlCache<CachedAuthUser>(20_000, 1000, "auth_user");

async function fetchAuthUserById(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      ...safeUserSelect,
      tokenVersion: true,
    },
  });
}

export function invalidateAuthUserCache(userId: string): void {
  authUserCache.delete(userId);
}

export function clearAuthUserCache(): void {
  authUserCache.clear();
}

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

    let user = authUserCache.get(decoded.sub);
    if (!user) {
      const fetched = await fetchAuthUserById(decoded.sub);
      if (fetched) {
        authUserCache.set(decoded.sub, fetched);
        user = fetched;
      }
    }

    if (!user) {
      throw new AppError("Authentication failed. User account not found.", 401);
    }

    if (user.tokenVersion !== decoded.tokenVersion) {
      authUserCache.delete(decoded.sub);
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
