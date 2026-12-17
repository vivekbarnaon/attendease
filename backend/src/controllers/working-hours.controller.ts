import type { Request, Response } from "express";
import { AppError } from "../utils/AppError.js";
import {
  employeeIdParamSchema,
  personalDailyQuerySchema,
  personalMonthlyQuerySchema,
  personalWeeklyQuerySchema,
  workforceWorkingHoursQuerySchema,
} from "../validators/working-hours.validator.js";
import {
  getEmployeeWorkingHoursDetails,
  getPersonalDailyWorkingHours,
  getPersonalMonthlyWorkingHours,
  getPersonalWeeklyWorkingHours,
  getWorkforceWorkingHours,
} from "../services/working-hours.service.js";

export async function getMyDailyWorkingHours(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }
  const query = personalDailyQuerySchema.parse(req.query);
  const data = await getPersonalDailyWorkingHours(req.user.id, query);
  res.status(200).json({
    success: true,
    data,
  });
}

export async function getMyWeeklyWorkingHours(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }
  const query = personalWeeklyQuerySchema.parse(req.query);
  const data = await getPersonalWeeklyWorkingHours(req.user.id, query);
  res.status(200).json({
    success: true,
    data,
  });
}

export async function getMyMonthlyWorkingHours(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }
  const query = personalMonthlyQuerySchema.parse(req.query);
  const data = await getPersonalMonthlyWorkingHours(req.user.id, query);
  res.status(200).json({
    success: true,
    data,
  });
}

export async function listWorkforceWorkingHours(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }
  const query = workforceWorkingHoursQuerySchema.parse(req.query);
  const data = await getWorkforceWorkingHours(query, req.user.role);
  res.status(200).json({
    success: true,
    data,
  });
}

export async function getEmployeeWorkingHours(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }
  const { id } = employeeIdParamSchema.parse(req.params);
  const query = personalMonthlyQuerySchema.parse(req.query);
  const data = await getEmployeeWorkingHoursDetails(id, query, req.user);
  res.status(200).json({
    success: true,
    data,
  });
}
