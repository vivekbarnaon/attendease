import type { NextFunction, Request, Response } from "express";
import type { Role } from "../generated/prisma/enums.js";
import { AppError } from "../utils/AppError.js";

export function authorize(...allowedRoles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError("Authentication required.", 401));
      return;
    }

    // Always enforce permissions against the database-backed req.user.role
    if (!allowedRoles.includes(req.user.role)) {
      next(
        new AppError(
          "Forbidden: you do not have permission to access this resource.",
          403
        )
      );
      return;
    }

    next();
  };
}
