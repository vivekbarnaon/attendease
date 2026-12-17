import type { NextFunction, Request, Response } from "express";

const NO_STORE_PREFIXES = [
  "/api/health",
  "/api/auth",
  "/api/notifications",
  "/api/attendance/me/today",
];

const PRIVATE_MAX_AGE_PATHS = new Set([
  "/api/attendance/policy",
  "/api/leave/types",
]);

function normalizePath(path: string): string {
  if (path.length > 1 && path.endsWith("/")) {
    return path.slice(0, -1);
  }
  return path;
}

/**
 * Resolves the appropriate Cache-Control header value for a request.
 */
export function resolveCacheControlHeader(req: Request): string {
  if (req.method !== "GET" && req.method !== "HEAD") {
    return "no-store";
  }

  const path = normalizePath(req.path);

  if (
    NO_STORE_PREFIXES.some(
      (prefix) => path === prefix || path.startsWith(`${prefix}/`)
    )
  ) {
    return "no-store";
  }

  if (PRIVATE_MAX_AGE_PATHS.has(path)) {
    return "private, max-age=300";
  }

  return "private, no-cache";
}

/**
 * Sets safe per-route Cache-Control policies before route handlers execute.
 */
export function cacheControlMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  res.setHeader("Cache-Control", resolveCacheControlHeader(req));
  next();
}
