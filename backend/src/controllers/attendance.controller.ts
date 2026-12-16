import type { Request, Response } from "express";
import {
  checkInUser,
  checkOutUser,
  getAttendanceById,
  getMyAttendance,
  getMyTodayAttendance,
  getOrCreateAttendancePolicy,
  getWorkforceAttendance,
  updateAttendancePolicy,
  updateAttendanceRecord,
} from "../services/attendance.service.js";
import { AppError } from "../utils/AppError.js";
import {
  attendanceIdParamSchema,
  listMyAttendanceQuerySchema,
  listWorkforceAttendanceQuerySchema,
  updateAttendancePolicySchema,
  updateAttendanceSchema,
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

export async function getPersonalTodayAttendance(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }

  const data = await getMyTodayAttendance(req.user.id);
  res.status(200).json({
    success: true,
    data,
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

export async function getPolicy(
  _req: Request,
  res: Response
): Promise<void> {
  const policy = await getOrCreateAttendancePolicy();
  res.status(200).json({
    success: true,
    data: { policy },
  });
}

export async function patchPolicy(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }

  const body = updateAttendancePolicySchema.parse(req.body);
  const policy = await updateAttendancePolicy(req.user.id, body);
  res.status(200).json({
    success: true,
    message: "Attendance policy updated successfully.",
    data: { policy },
  });
}

export async function listAllAttendance(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }

  const query = listWorkforceAttendanceQuerySchema.parse(req.query);
  const data = await getWorkforceAttendance(query, req.user.role);

  res.status(200).json({
    success: true,
    data,
  });
}

export async function getAttendanceDetails(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }

  const { id } = attendanceIdParamSchema.parse(req.params);
  const data = await getAttendanceById(id, {
    id: req.user.id,
    role: req.user.role,
  });

  res.status(200).json({
    success: true,
    data,
  });
}

export async function patchAttendanceRecord(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }

  const { id } = attendanceIdParamSchema.parse(req.params);
  const body = updateAttendanceSchema.parse(req.body);
  const attendance = await updateAttendanceRecord(
    id,
    { id: req.user.id, role: req.user.role },
    body
  );

  res.status(200).json({
    success: true,
    message: "Attendance record updated and audit-logged successfully.",
    data: { attendance },
  });
}
