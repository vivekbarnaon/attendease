import { Router } from "express";
import adminRouter from "./admin.routes.js";
import attendanceRouter from "./attendance.routes.js";
import authRouter from "./auth.routes.js";
import employeeRouter from "./employee.routes.js";
import healthRouter from "./health.routes.js";
import hrRouter from "./hr.routes.js";
import leaveRouter from "./leave.routes.js";
import notificationRouter from "./notification.routes.js";
import reportsRouter from "./reports.routes.js";
import workingHoursRouter from "./working-hours.routes.js";

const apiRouter = Router();

apiRouter.use("/health", healthRouter);
apiRouter.use("/auth", authRouter);
apiRouter.use("/admin", adminRouter);
apiRouter.use("/hr", hrRouter);
apiRouter.use("/employee", employeeRouter);
apiRouter.use("/attendance", attendanceRouter);
apiRouter.use("/leave", leaveRouter);
apiRouter.use("/notifications", notificationRouter);
apiRouter.use("/working-hours", workingHoursRouter);
apiRouter.use("/reports", reportsRouter);

// Future domain route modules will be mounted here:
// /departments

export default apiRouter;
