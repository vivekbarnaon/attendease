import { Router } from "express";
import {
  checkIn,
  checkOut,
  getAttendanceDetails,
  getPersonalAttendance,
  getPersonalTodayAttendance,
  getPolicy,
  listAllAttendance,
  patchAttendanceRecord,
  patchPolicy,
} from "../controllers/attendance.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const attendanceRouter = Router();

attendanceRouter.use(authenticate);

// Active company attendance policy
attendanceRouter.get(
  "/policy",
  authorize("ADMIN", "HR", "EMPLOYEE"),
  getPolicy
);
attendanceRouter.patch("/policy", authorize("ADMIN"), patchPolicy);

// Personal attendance actions shared by HR and EMPLOYEE
attendanceRouter.post("/check-in", authorize("HR", "EMPLOYEE"), checkIn);
attendanceRouter.post("/check-out", authorize("HR", "EMPLOYEE"), checkOut);
attendanceRouter.get(
  "/me/today",
  authorize("HR", "EMPLOYEE"),
  getPersonalTodayAttendance
);
attendanceRouter.get("/me", authorize("HR", "EMPLOYEE"), getPersonalAttendance);

// Authorized organization / workforce attendance management
attendanceRouter.get("/", authorize("ADMIN", "HR"), listAllAttendance);
attendanceRouter.get(
  "/:id",
  authorize("ADMIN", "HR", "EMPLOYEE"),
  getAttendanceDetails
);
attendanceRouter.patch("/:id", authorize("ADMIN", "HR"), patchAttendanceRecord);

export default attendanceRouter;
