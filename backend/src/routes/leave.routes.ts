import { Router } from "express";
import {
  approveLeave,
  cancelLeave,
  createLeaveApplication,
  createLeaveType,
  getLeaveDetails,
  getLeaveTypes,
  getPersonalLeaveBalance,
  getPersonalLeaves,
  listAllLeaves,
  patchLeaveType,
  rejectLeave,
  reviewLeave,
} from "../controllers/leave.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const leaveRouter = Router();

leaveRouter.use(authenticate);

// Configurable leave types & policies
leaveRouter.get("/types", authorize("ADMIN", "HR", "EMPLOYEE"), getLeaveTypes);
leaveRouter.post("/types", authorize("ADMIN"), createLeaveType);
leaveRouter.patch("/types/:id", authorize("ADMIN"), patchLeaveType);

// Personal leave actions shared by HR and EMPLOYEE
leaveRouter.get("/me", authorize("HR", "EMPLOYEE"), getPersonalLeaves);
leaveRouter.get(
  "/me/balance",
  authorize("HR", "EMPLOYEE"),
  getPersonalLeaveBalance
);
leaveRouter.post("/", authorize("HR", "EMPLOYEE"), createLeaveApplication);
leaveRouter.patch("/:id/cancel", authorize("HR", "EMPLOYEE"), cancelLeave);

// Workforce / Organization leave overview & HR approval workflow
leaveRouter.get("/", authorize("ADMIN", "HR"), listAllLeaves);
leaveRouter.get(
  "/:id",
  authorize("ADMIN", "HR", "EMPLOYEE"),
  getLeaveDetails
);
leaveRouter.patch("/:id/approve", authorize("HR"), approveLeave);
leaveRouter.patch("/:id/reject", authorize("HR"), rejectLeave);
leaveRouter.patch("/:id/review", authorize("HR"), reviewLeave);

export default leaveRouter;
