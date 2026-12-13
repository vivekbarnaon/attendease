import { Router } from "express";
import {
  acceptInvitationController,
  forgotPassword,
  getCurrentUser,
  login,
  logout,
  resetPassword,
} from "../controllers/auth.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import {
  loginRateLimiter,
  passwordResetRateLimiter,
} from "../middleware/rateLimiters.js";

const authRouter = Router();

authRouter.post("/login", loginRateLimiter, login);
authRouter.post("/logout", logout);
authRouter.get("/me", authenticate, getCurrentUser);
authRouter.post("/forgot-password", passwordResetRateLimiter, forgotPassword);
authRouter.post("/reset-password", passwordResetRateLimiter, resetPassword);
authRouter.post("/accept-invitation", acceptInvitationController);

export default authRouter;
