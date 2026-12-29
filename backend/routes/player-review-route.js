import express from "express";

import {
  createPlayerReview,
  getPlayerReviews,
} from "../controllers/playerReviewController.js";
import requirePermission from "../middlewares/requirePermission.js";
import verifyToken from "../middlewares/verifyToken.js";

const router = express.Router();

// PUBLIC: xem danh sách đánh giá + ratingStats của 1 người chơi
router.get("/players/:playerId", getPlayerReviews);

// PLAYER: đánh giá người chơi cùng trận COMPLETED
router.post(
  "/",
  verifyToken,
  requirePermission("match:review_player"),
  createPlayerReview,
);

export default router;
