import type { Request, Response } from "express";
import {
  createInvitedUser,
  getAdminOverview,
  listUsers,
  updateUserStatus,
} from "../services/invitation.service.js";
import { AppError } from "../utils/AppError.js";
import {
  createInvitedUserSchema,
  listUsersQuerySchema,
  updateUserStatusSchema,
  userIdParamSchema,
} from "../validators/admin.validator.js";

export async function createUserInvitation(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }

  const input = createInvitedUserSchema.parse(req.body);
  const user = await createInvitedUser(req.user.id, input);

  res.status(201).json({
    success: true,
    message: "User created and invitation email sent successfully.",
    data: {
      user,
    },
  });
}

export async function getUsers(req: Request, res: Response): Promise<void> {
  const query = listUsersQuerySchema.parse(req.query);
  const result = await listUsers(query);

  res.status(200).json({
    success: true,
    data: result,
  });
}

export async function patchUserStatus(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }

  const { id } = userIdParamSchema.parse(req.params);
  const { isActive } = updateUserStatusSchema.parse(req.body);

  const user = await updateUserStatus(req.user.id, id, isActive);

  res.status(200).json({
    success: true,
    message: `User account ${user.isActive ? "activated" : "deactivated"} successfully.`,
    data: {
      user,
    },
  });
}

export async function getOverview(
  _req: Request,
  res: Response
): Promise<void> {
  const overview = await getAdminOverview();

  res.status(200).json({
    success: true,
    data: overview,
  });
}
