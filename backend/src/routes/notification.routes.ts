import { Router } from "express";
import {
  listMyNotifications,
  readAllNotifications,
  readNotification,
} from "../controllers/notification.controller.js";
import { authenticate } from "../middleware/authenticate.js";

const notificationRouter = Router();

notificationRouter.use(authenticate);

notificationRouter.get("/me", listMyNotifications);
notificationRouter.patch("/read-all", readAllNotifications);
notificationRouter.patch("/:id/read", readNotification);

export default notificationRouter;
