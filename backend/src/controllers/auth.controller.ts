import type { Request, Response } from "express";
import {
  loginWithEmailPassword,
  requestPasswordReset,
  resetPasswordWithToken,
} from "../services/auth.service.js";
import { acceptInvitation } from "../services/invitation.service.js";
import {
  AUTH_COOKIE_NAME,
  getAuthCookieOptions,
  getClearAuthCookieOptions,
} from "../utils/jwt.js";
import {
  acceptInvitationSchema,
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
} from "../validators/auth.validator.js";

export async function login(req: Request, res: Response): Promise<void> {
  const input = loginSchema.parse(req.body);
  const result = await loginWithEmailPassword(input);

  res.cookie(
    AUTH_COOKIE_NAME,
    result.token,
    getAuthCookieOptions(result.rememberMe)
  );

  res.status(200).json({
    success: true,
    message: "Signed in successfully.",
    data: {
      user: result.user,
    },
  });
}

export function logout(_req: Request, res: Response): void {
  res.clearCookie(AUTH_COOKIE_NAME, getClearAuthCookieOptions());

  res.status(200).json({
    success: true,
    message: "Signed out successfully.",
  });
}

export function getCurrentUser(req: Request, res: Response): void {
  res.status(200).json({
    success: true,
    data: {
      user: req.user,
    },
  });
}

export async function forgotPassword(
  req: Request,
  res: Response
): Promise<void> {
  const input = forgotPasswordSchema.parse(req.body);
  await requestPasswordReset(input.email);

  res.status(200).json({
    success: true,
    message:
      "If an active account with that email exists, a password reset link has been sent.",
  });
}

export async function resetPassword(
  req: Request,
  res: Response
): Promise<void> {
  const input = resetPasswordSchema.parse(req.body);
  await resetPasswordWithToken(input);

  res.clearCookie(AUTH_COOKIE_NAME, getClearAuthCookieOptions());

  res.status(200).json({
    success: true,
    message:
      "Password reset successfully. Please sign in with your new password.",
  });
}

export async function acceptInvitationController(
  req: Request,
  res: Response
): Promise<void> {
  const input = acceptInvitationSchema.parse(req.body);
  const user = await acceptInvitation(input);

  res.status(200).json({
    success: true,
    message: "Account activated successfully. You can now sign in.",
    data: {
      user,
    },
  });
}
