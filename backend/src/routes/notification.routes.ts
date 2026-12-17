import { Router } from "express";
import {
  getMyUnreadCount,
  listMyNotifications,
  readAllNotifications,
  readNotification,
  removeNotification,
} from "../controllers/notification.controller.js";
import { authenticate } from "../middleware/authenticate.js";

const notificationRouter = Router();

notificationRouter.use(authenticate);

notificationRouter.get("/", listMyNotifications);
notificationRouter.get("/me", listMyNotifications);
notificationRouter.get("/unread-count", getMyUnreadCount);
notificationRouter.patch("/read-all", readAllNotifications);
notificationRouter.patch("/:id/read", readNotification);
notificationRouter.delete("/:id", removeNotification);

export default notificationRouter;
