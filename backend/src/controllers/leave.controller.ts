import type { Request, Response } from "express";
import {
  applyLeave,
  getMyLeaves,
  getWorkforceLeaves,
  reviewLeaveRequest,
} from "../services/leave.service.js";
import { AppError } from "../utils/AppError.js";
import {
  applyLeaveSchema,
  leaveIdParamSchema,
  listMyLeavesQuerySchema,
  listWorkforceLeavesQuerySchema,
  reviewLeaveSchema,
} from "../validators/leave.validator.js";

export async function getPersonalLeaves(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }

  const query = listMyLeavesQuerySchema.parse(req.query);
  const data = await getMyLeaves(req.user.id, query);

  res.status(200).json({
    success: true,
    data,
  });
}

export async function createLeaveApplication(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }

  const input = applyLeaveSchema.parse(req.body);
  const leaveRequest = await applyLeave(req.user.id, input);

  res.status(201).json({
    success: true,
    message: "Leave application submitted successfully.",
    data: { leaveRequest },
  });
}

export async function listAllLeaves(
  req: Request,
  res: Response
): Promise<void> {
  const query = listWorkforceLeavesQuerySchema.parse(req.query);
  const data = await getWorkforceLeaves(query);

  res.status(200).json({
    success: true,
    data,
  });
}

export async function reviewLeave(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }

  const { id } = leaveIdParamSchema.parse(req.params);
  const input = reviewLeaveSchema.parse(req.body);
  const leaveRequest = await reviewLeaveRequest(req.user.id, id, input);

  res.status(200).json({
    success: true,
    message: `Leave request ${leaveRequest.status.toLowerCase()} successfully.`,
    data: { leaveRequest },
  });
}
