import type { Request, Response } from "express";
import { AppError } from "../utils/AppError.js";
import { reportQuerySchema } from "../validators/working-hours.validator.js";
import {
  getAttendanceReport,
  getWorkingHoursReport,
} from "../services/reports.service.js";

export async function getAttendanceReportHandler(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }
  const query = reportQuerySchema.parse(req.query);
  const result = await getAttendanceReport(req.user, query);

  if (result.format === "csv") {
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${result.filename}"`
    );
    res.status(200).send(result.csvContent);
    return;
  }

  res.status(200).json({
    success: true,
    data: result,
  });
}

export async function getWorkingHoursReportHandler(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }
  const query = reportQuerySchema.parse(req.query);
  const result = await getWorkingHoursReport(req.user, query);

  if (result.format === "csv") {
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${result.filename}"`
    );
    res.status(200).send(result.csvContent);
    return;
  }

  res.status(200).json({
    success: true,
    data: result,
  });
}
