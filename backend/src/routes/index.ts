import { Router } from "express";
import adminRouter from "./admin.routes.js";
import attendanceRouter from "./attendance.routes.js";
import authRouter from "./auth.routes.js";
import healthRouter from "./health.routes.js";
import hrRouter from "./hr.routes.js";
import leaveRouter from "./leave.routes.js";

const apiRouter = Router();

apiRouter.use("/health", healthRouter);
apiRouter.use("/auth", authRouter);
apiRouter.use("/admin", adminRouter);
apiRouter.use("/hr", hrRouter);
apiRouter.use("/attendance", attendanceRouter);
apiRouter.use("/leave", leaveRouter);

// Future domain route modules will be mounted here:
// /employee, /departments, /reports

export default apiRouter;
