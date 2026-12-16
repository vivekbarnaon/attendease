import type { Request, Response } from "express";
import {
  getEmployeeDashboard,
  getEmployeeWorkingHours,
  updateEmployeeProfile,
} from "../services/employee.service.js";
import { AppError } from "../utils/AppError.js";
import { updateEmployeeProfileSchema } from "../validators/employee.validator.js";

export async function getDashboard(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }

  const data = await getEmployeeDashboard(req.user.id);
  res.status(200).json({
    success: true,
    data,
  });
}

export async function getWorkingHours(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }

  const data = await getEmployeeWorkingHours(req.user.id);
  res.status(200).json({
    success: true,
    data,
  });
}

export async function patchProfile(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }

  const input = updateEmployeeProfileSchema.parse(req.body);
  const user = await updateEmployeeProfile(req.user.id, input);

  res.status(200).json({
    success: true,
    message: "Profile updated successfully.",
    data: { user },
  });
}
