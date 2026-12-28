import express from "express";

import * as matchRegistrationController from "../controllers/matchRegistrationController.js";
import * as matchRequestController from "../controllers/matchRequestController.js";
import verifyToken from "../middlewares/verifyToken.js";

const router = express.Router();

// Đặt route tĩnh (/public) trước /:id để tránh bị Express bắt nhầm thành ObjectId

// PUBLIC: Section Home & trang Xem tất cả
router.get("/public", matchRequestController.getPublicMatchRequests);
router.get("/public/:id", matchRequestController.getPublicMatchRequestById);

// AUTH: chi tiết kèo theo ngữ cảnh đội (chặn người ngoài xem kèo DIRECT)
router.get("/:id", verifyToken, matchRequestController.getMatchRequestById);

// AUTH (Captain Đội A): mở công khai DIRECT -> PUBLIC
router.patch(
  "/:id/publish",
  verifyToken,
  matchRequestController.publishMatchRequest,
);

// AUTH (Captain Đội A): hủy kèo OPEN
router.patch(
  "/:id/cancel",
  verifyToken,
  matchRequestController.cancelMatchRequest,
);

// --- NESTED: MATCH REGISTRATIONS (có sẵn :id = matchRequestId trên URL) ---

// AUTH (Captain Đội A): mời thêm đội vào kèo OPEN
router.post(
  "/:id/invitations",
  verifyToken,
  matchRegistrationController.inviteTeam,
);

// AUTH (Captain đội khác): nộp đơn đấu vào kèo PUBLIC
router.post(
  "/:id/registrations",
  verifyToken,
  matchRegistrationController.applyToMatchRequest,
);

// AUTH (Captain Đội A): chọn 1 đơn JOINED -> chốt Match ngay (1 bước)
router.post(
  "/:id/registrations/:registrationId/confirm",
  verifyToken,
  matchRegistrationController.confirmMatchRegistration,
);

export default router;
