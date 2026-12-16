import type { Request, Response } from "express";
import { getHrDashboard, getHrEmployees } from "../services/hr.service.js";
import { AppError } from "../utils/AppError.js";
import { listHrEmployeesQuerySchema } from "../validators/hr.validator.js";

export async function getDashboard(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }

  const data = await getHrDashboard(req.user.id);
  res.status(200).json({
    success: true,
    data,
  });
}

export async function listEmployees(
  req: Request,
  res: Response
): Promise<void> {
  const query = listHrEmployeesQuerySchema.parse(req.query);
  const data = await getHrEmployees(query);

  res.status(200).json({
    success: true,
    data,
  });
}
