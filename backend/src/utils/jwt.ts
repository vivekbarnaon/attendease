import type { CookieOptions } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import type { Role } from "../generated/prisma/enums.js";
import type { AuthTokenPayload } from "../types/auth.types.js";
import { AppError } from "./AppError.js";

export const AUTH_COOKIE_NAME = "attendease_token";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const SEVEN_DAYS_MS = 7 * ONE_DAY_MS;

function getJwtSecret(): string {
  if (!env.JWT_SECRET || env.JWT_SECRET.trim().length < 32) {
    throw new AppError(
      "Server authentication secret is not properly configured.",
      500,
      undefined,
      false
    );
  }

  return env.JWT_SECRET;
}

export function signAuthToken(
  payload: AuthTokenPayload,
  rememberMe = false
): string {
  const expiresIn = (
    rememberMe ? "7d" : env.JWT_EXPIRES_IN
  ) as jwt.SignOptions["expiresIn"];

  return jwt.sign(payload, getJwtSecret(), {
    expiresIn,
    issuer: "attendease-api",
    audience: "attendease-client",
  });
}

export function verifyAuthToken(token: string): AuthTokenPayload {
  try {
    const decoded = jwt.verify(token, getJwtSecret(), {
      issuer: "attendease-api",
      audience: "attendease-client",
    });

    if (
      typeof decoded !== "object" ||
      decoded === null ||
      typeof decoded.sub !== "string" ||
      typeof decoded.role !== "string" ||
      typeof decoded.tokenVersion !== "number"
    ) {
      throw new AppError("Invalid authentication token.", 401);
    }

    return {
      sub: decoded.sub,
      role: decoded.role as Role,
      tokenVersion: decoded.tokenVersion,
    };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    throw new AppError("Invalid or expired authentication token.", 401);
  }
}

export function getAuthCookieOptions(rememberMe = false): CookieOptions {
  const isProduction = env.NODE_ENV === "production";

  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/",
    maxAge: rememberMe ? SEVEN_DAYS_MS : ONE_DAY_MS,
  };
}

export function getClearAuthCookieOptions(): CookieOptions {
  const isProduction = env.NODE_ENV === "production";

  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/",
  };
}
