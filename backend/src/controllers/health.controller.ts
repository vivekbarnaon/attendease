import type { Request, Response } from "express";

export function getHealthStatus(_req: Request, res: Response): void {
  res.status(200).json({
    success: true,
    message: "AttendEase API is running",
  });
}
