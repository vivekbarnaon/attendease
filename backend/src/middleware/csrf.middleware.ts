import type { NextFunction, Request, Response } from "express";
import { env, getAllowedOrigins } from "../config/env.js";
import { AppError } from "../utils/AppError.js";
import { AUTH_COOKIE_NAME } from "../utils/jwt.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Protects cookie-authenticated state-changing endpoints against cross-site request forgery
 * by validating the browser Origin / Referer against the configured FRONTEND_URL.
 */
export function csrfOriginCheck(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  if (SAFE_METHODS.has(req.method)) {
    next();
    return;
  }

  const allowedOrigins = getAllowedOrigins();
  const requestOrigin = req.get("origin");

  if (requestOrigin) {
    if (!allowedOrigins.has(requestOrigin)) {
      next(new AppError("CSRF validation failed: invalid request origin.", 403));
      return;
    }
    next();
    return;
  }

  const referer = req.get("referer");
  if (referer) {
    try {
      if (!allowedOrigins.has(new URL(referer).origin)) {
        next(
          new AppError("CSRF validation failed: invalid request referer.", 403)
        );
        return;
      }
    } catch {
      next(new AppError("CSRF validation failed: malformed referer.", 403));
      return;
    }
    next();
    return;
  }

  // In production browser traffic with an active auth cookie, require Origin or Referer
  if (env.NODE_ENV === "production" && req.cookies?.[AUTH_COOKIE_NAME]) {
    next(new AppError("CSRF validation failed: missing request origin.", 403));
    return;
  }

  next();
}
