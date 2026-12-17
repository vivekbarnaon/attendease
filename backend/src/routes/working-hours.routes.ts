import { Router } from "express";
import {
  getEmployeeWorkingHours,
  getMyDailyWorkingHours,
  getMyMonthlyWorkingHours,
  getMyWeeklyWorkingHours,
  listWorkforceWorkingHours,
} from "../controllers/working-hours.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const workingHoursRouter = Router();

workingHoursRouter.use(authenticate);

// Personal working-hour summaries (shared by EMPLOYEE and HR)
workingHoursRouter.get(
  "/me/daily",
  authorize("EMPLOYEE", "HR"),
  getMyDailyWorkingHours
);
workingHoursRouter.get(
  "/me/weekly",
  authorize("EMPLOYEE", "HR"),
  getMyWeeklyWorkingHours
);
workingHoursRouter.get(
  "/me/monthly",
  authorize("EMPLOYEE", "HR"),
  getMyMonthlyWorkingHours
);

// Authorized workforce & individual working-hour details
workingHoursRouter.get(
  "/",
  authorize("ADMIN", "HR"),
  listWorkforceWorkingHours
);
workingHoursRouter.get(
  "/employee/:id",
  authorize("ADMIN", "HR", "EMPLOYEE"),
  getEmployeeWorkingHours
);

export default workingHoursRouter;
