import { Router } from "express";
import {
  createLeaveApplication,
  getPersonalLeaves,
  listAllLeaves,
  reviewLeave,
} from "../controllers/leave.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const leaveRouter = Router();

leaveRouter.use(authenticate);

// Personal leave actions shared by HR and EMPLOYEE
leaveRouter.get("/me", authorize("HR", "EMPLOYEE"), getPersonalLeaves);
leaveRouter.post("/", authorize("HR", "EMPLOYEE"), createLeaveApplication);

// HR-only workforce leave management
leaveRouter.get("/", authorize("HR"), listAllLeaves);
leaveRouter.patch("/:id/review", authorize("HR"), reviewLeave);

export default leaveRouter;
