import { Router } from "express";
import adminRouter from "./admin.routes.js";
import authRouter from "./auth.routes.js";
import healthRouter from "./health.routes.js";

const apiRouter = Router();

apiRouter.use("/health", healthRouter);
apiRouter.use("/auth", authRouter);
apiRouter.use("/admin", adminRouter);

// Future domain route modules will be mounted here:
// /hr, /employee, /attendance, /leave, /departments, /reports

export default apiRouter;
