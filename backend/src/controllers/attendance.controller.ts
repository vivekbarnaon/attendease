import type { Request, Response } from "express";
import {
  checkInUser,
  checkOutUser,
  getMyAttendance,
  getWorkforceAttendance,
} from "../services/attendance.service.js";
import { AppError } from "../utils/AppError.js";
import {
  listMyAttendanceQuerySchema,
  listWorkforceAttendanceQuerySchema,
} from "../validators/attendance.validator.js";

export async function checkIn(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }

  const record = await checkInUser(req.user.id);
  res.status(201).json({
    success: true,
    message: "Checked in successfully.",
    data: { attendance: record },
  });
}

export async function checkOut(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }

  const record = await checkOutUser(req.user.id);
  res.status(200).json({
    success: true,
    message: "Checked out successfully.",
    data: { attendance: record },
  });
}

export async function getPersonalAttendance(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }

  const query = listMyAttendanceQuerySchema.parse(req.query);
  const data = await getMyAttendance(req.user.id, query);

  res.status(200).json({
    success: true,
    data,
  });
}

export async function listAllAttendance(
  req: Request,
  res: Response
): Promise<void> {
  const query = listWorkforceAttendanceQuerySchema.parse(req.query);
  const data = await getWorkforceAttendance(query);

  res.status(200).json({
    success: true,
    data,
  });
}
