import express from "express";

import * as matchController from "../controllers/matchController.js";
import requirePermission from "../middlewares/requirePermission.js";
import verifyToken from "../middlewares/verifyToken.js";

const router = express.Router();

// Đặt route tĩnh (/admin/...) trước /:id

// PUBLIC: danh sách trận đấu (lọc theo status, matchFormat, skillLevel, teamId, from, to)
router.get("/", matchController.getMatches);

// ADMIN: Dashboard giám sát trận & lọc DISPUTED
router.get(
  "/admin/all",
  verifyToken,
  requirePermission("dispute:resolve"),
  matchController.getAllMatchesForAdmin,
);

router.patch(
  "/admin/:id/resolve",
  verifyToken,
  requirePermission("dispute:resolve"),
  matchController.resolveMatchResult,
);

router.patch(
  "/admin/:id/cancel",
  verifyToken,
  requirePermission("match:cancel_force"),
  matchController.cancelMatchByAdmin,
);

// PUBLIC: chi tiết trận đấu (kèm activeBooking)
router.get("/:id", matchController.getMatchById);

// AUTH (Captain Đội A / B): gửi tỉ số (mỗi đội chỉ gửi 1 lần, kèm tùy chọn playedPlayerIds điểm danh)
router.patch("/:id/result", verifyToken, matchController.submitMatchResult);

// AUTH (Captain Đội A / B): hủy trận SCHEDULED trước startTime
router.patch("/:id/cancel", verifyToken, matchController.cancelMatch);

export default router;
