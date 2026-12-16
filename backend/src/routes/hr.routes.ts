import { Router } from "express";
import { getDashboard, listEmployees } from "../controllers/hr.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const hrRouter = Router();

// Strictly HR-only workforce management endpoints
hrRouter.use(authenticate, authorize("HR"));

hrRouter.get("/dashboard", getDashboard);
hrRouter.get("/employees", listEmployees);

export default hrRouter;
