import type { Request, Response } from "express";
import {
  applyLeave,
  approveLeaveRequest,
  cancelLeaveRequest,
  createLeaveTypePolicy,
  getLeaveById,
  getMyLeaveBalances,
  getMyLeaves,
  getWorkforceLeaves,
  listLeaveTypes,
  rejectLeaveRequest,
  updateLeaveTypePolicy,
} from "../services/leave.service.js";
import { AppError } from "../utils/AppError.js";
import {
  applyLeaveSchema,
  createLeaveTypeSchema,
  leaveIdParamSchema,
  leaveTypeIdParamSchema,
  listMyLeavesQuerySchema,
  listWorkforceLeavesQuerySchema,
  rejectLeaveSchema,
  reviewLeaveSchema,
  updateLeaveTypeSchema,
} from "../validators/leave.validator.js";

export async function getLeaveTypes(
  req: Request,
  res: Response
): Promise<void> {
  const includeInactive =
    req.user?.role === "ADMIN" && req.query.includeInactive === "true";
  const leaveTypes = await listLeaveTypes(includeInactive);
  res.status(200).json({ success: true, data: { leaveTypes } });
}

export async function createLeaveType(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }

  const input = createLeaveTypeSchema.parse(req.body);
  const leaveType = await createLeaveTypePolicy(req.user.id, input);
  res.status(201).json({
    success: true,
    message: "Leave type created successfully.",
    data: { leaveType },
  });
}

export async function patchLeaveType(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }

  const { id } = leaveTypeIdParamSchema.parse(req.params);
  const input = updateLeaveTypeSchema.parse(req.body);
  const leaveType = await updateLeaveTypePolicy(req.user.id, id, input);
  res.status(200).json({
    success: true,
    message: "Leave policy updated successfully.",
    data: { leaveType },
  });
}

export async function getPersonalLeaveBalance(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }

  const data = await getMyLeaveBalances(req.user.id);
  res.status(200).json({ success: true, data });
}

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
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }

  const query = listWorkforceLeavesQuerySchema.parse(req.query);
  const data = await getWorkforceLeaves(query, req.user.role);

  res.status(200).json({
    success: true,
    data,
  });
}

export async function getLeaveDetails(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }

  const { id } = leaveIdParamSchema.parse(req.params);
  const data = await getLeaveById(id, {
    id: req.user.id,
    role: req.user.role,
  });

  res.status(200).json({
    success: true,
    data,
  });
}

export async function approveLeave(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }

  const { id } = leaveIdParamSchema.parse(req.params);
  const leaveRequest = await approveLeaveRequest(req.user.id, id);

  res.status(200).json({
    success: true,
    message: "Leave request approved successfully.",
    data: { leaveRequest },
  });
}

export async function rejectLeave(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }

  const { id } = leaveIdParamSchema.parse(req.params);
  const input = rejectLeaveSchema.parse(req.body);
  const leaveRequest = await rejectLeaveRequest(
    req.user.id,
    id,
    input.rejectionReason
  );

  res.status(200).json({
    success: true,
    message: "Leave request rejected successfully.",
    data: { leaveRequest },
  });
}

export async function reviewLeave(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }

  const { id } = leaveIdParamSchema.parse(req.params);
  const input = reviewLeaveSchema.parse(req.body);
  const leaveRequest =
    input.status === "APPROVED"
      ? await approveLeaveRequest(req.user.id, id)
      : await rejectLeaveRequest(
          req.user.id,
          id,
          input.rejectionReason ?? "Rejected by HR."
        );

  res.status(200).json({
    success: true,
    message: `Leave request ${leaveRequest.status.toLowerCase()} successfully.`,
    data: { leaveRequest },
  });
}

export async function cancelLeave(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }

  const { id } = leaveIdParamSchema.parse(req.params);
  const leaveRequest = await cancelLeaveRequest(req.user.id, id);

  res.status(200).json({
    success: true,
    message: "Leave request cancelled successfully.",
    data: { leaveRequest },
  });
}
