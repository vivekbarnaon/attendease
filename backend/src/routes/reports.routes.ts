import { Router } from "express";
import {
  getAttendanceReportHandler,
  getWorkingHoursReportHandler,
} from "../controllers/reports.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const reportsRouter = Router();

reportsRouter.use(authenticate);

reportsRouter.get(
  "/attendance",
  authorize("ADMIN", "HR", "EMPLOYEE"),
  getAttendanceReportHandler
);
reportsRouter.get(
  "/working-hours",
  authorize("ADMIN", "HR", "EMPLOYEE"),
  getWorkingHoursReportHandler
);

export default reportsRouter;
