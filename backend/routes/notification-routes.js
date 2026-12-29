import express from "express";

import * as notificationController from "../controllers/notificationController.js";
import verifyToken from "../middlewares/verifyToken.js";

const router = express.Router();

router.use(verifyToken);

// Lấy danh sách thông báo (?page=1&limit=20&unreadOnly=true)
router.get("/", notificationController.getMyNotifications);

// Đếm số chưa đọc
router.get("/unread-count", notificationController.getUnreadCount);

// Đánh dấu tất cả đã đọc
router.patch("/read-all", notificationController.markAllAsRead);

// Đánh dấu 1 thông báo đã đọc
router.patch("/:id/read", notificationController.markAsRead);

export default router;
