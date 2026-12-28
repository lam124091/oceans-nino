import express from "express";

import * as practiceController from "../controllers/practiceController.js";
import verifyToken from "../middlewares/verifyToken.js";

const router = express.Router();

// PUBLIC: danh sách buổi tập đang mở tuyển người ngoài (trang Home / Tìm kèo)
router.get("/public", practiceController.getPublicPractices);

// PUBLIC: chi tiết buổi tập (kèm activeBooking nếu đã đặt sân)
router.get("/:id", practiceController.getPracticeById);

// AUTH (người tạo hoặc Captain): sửa / mở PUBLIC / hủy / đánh dấu hoàn thành
router.patch("/:id", verifyToken, practiceController.updatePractice);

// AUTH: tham gia / rút lui khỏi buổi tập
router.post("/:id/participants", verifyToken, practiceController.joinPractice);
router.delete(
  "/:id/participants",
  verifyToken,
  practiceController.leavePractice,
);

export default router;
