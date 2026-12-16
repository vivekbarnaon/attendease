import { Router } from "express";
import {
  checkIn,
  checkOut,
  getPersonalAttendance,
  listAllAttendance,
} from "../controllers/attendance.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const attendanceRouter = Router();

attendanceRouter.use(authenticate);

// Personal attendance actions shared by HR and EMPLOYEE
attendanceRouter.post("/check-in", authorize("HR", "EMPLOYEE"), checkIn);
attendanceRouter.post("/check-out", authorize("HR", "EMPLOYEE"), checkOut);
attendanceRouter.get("/me", authorize("HR", "EMPLOYEE"), getPersonalAttendance);

// HR-only workforce attendance overview
attendanceRouter.get("/", authorize("HR"), listAllAttendance);

export default attendanceRouter;
