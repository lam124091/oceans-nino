import express from "express";

import {
  createCourtReview,
  getCourtReviews,
} from "../controllers/courtReviewController.js";
import verifyToken from "../middlewares/verifyToken.js";

const router = express.Router();

// PUBLIC: xem danh sách đánh giá + ratingStats của 1 sân
router.get("/courts/:courtId", getCourtReviews);

// PLAYER: gửi đánh giá từ booking đã kết thúc
router.post("/", verifyToken, createCourtReview);

export default router;
