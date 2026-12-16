import { Router } from "express";
import {
  createUserInvitation,
  getOverview,
  getUsers,
  patchUserStatus,
} from "../controllers/admin.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const adminRouter = Router();

// All Admin routes require authentication + ADMIN database role
adminRouter.use(authenticate, authorize("ADMIN"));

adminRouter.get("/overview", getOverview);
adminRouter.post("/users", createUserInvitation);
adminRouter.get("/users", getUsers);
adminRouter.patch("/users/:id/status", patchUserStatus);

export default adminRouter;
