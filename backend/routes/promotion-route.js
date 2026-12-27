import express from "express";

import * as promotionController from "../controllers/promotionController.js";
import { requirePermission } from "../middlewares/requirePermission.js";
import verifyToken from "../middlewares/verifyToken.js";

const router = express.Router();

// GET AVAILABLE PROMOTIONS (Popup "Chọn mã" - đã đăng nhập)
router.get(
  "/available",
  verifyToken,
  promotionController.getAvailablePromotions,
);

// VALIDATE PROMOTION CODE (Nút Apply ở trang Booking - chưa trừ lượt)
router.post("/validate", verifyToken, promotionController.validatePromotion);

// GET PROMOTIONS (Admin)
router.get(
  "/",
  verifyToken,
  requirePermission("booking:manage"),
  promotionController.getPromotions,
);

// GET PROMOTION DETAIL (Admin)
router.get(
  "/:id",
  verifyToken,
  requirePermission("booking:manage"),
  promotionController.getPromotionById,
);

// CREATE PROMOTION (Admin)
router.post(
  "/",
  verifyToken,
  requirePermission("booking:manage"),
  promotionController.createPromotion,
);

// UPDATE PROMOTION (Admin)
router.patch(
  "/:id",
  verifyToken,
  requirePermission("booking:manage"),
  promotionController.updatePromotion,
);

// DEACTIVATE PROMOTION (Admin - soft delete)
router.delete(
  "/:id",
  verifyToken,
  requirePermission("booking:manage"),
  promotionController.deactivatePromotion,
);

export default router;
