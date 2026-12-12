import { Router } from "express";
import healthRouter from "./health.routes.js";

const apiRouter = Router();

apiRouter.use("/health", healthRouter);

// Future domain route modules will be mounted here:
// /auth, /admin, /hr, /employee, /attendance, /leave, /departments, /reports

export default apiRouter;
