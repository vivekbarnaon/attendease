import { Router } from "express";
import {
  getDashboard,
  getWorkingHours,
  patchProfile,
} from "../controllers/employee.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const employeeRouter = Router();

// Strictly EMPLOYEE-only personal workspace endpoints
employeeRouter.use(authenticate, authorize("EMPLOYEE"));

employeeRouter.get("/dashboard", getDashboard);
employeeRouter.get("/working-hours", getWorkingHours);
employeeRouter.patch("/profile", patchProfile);

export default employeeRouter;
