import express from "express";

import * as teamRequestController from "../controllers/teamRequestController.js";
import verifyToken from "../middlewares/verifyToken.js";

const router = express.Router();

// PLAYER: xem các đơn xin vào / lời mời của chính mình (?type=JOIN_REQUEST|INVITE&status=PENDING)
router.get("/me", verifyToken, teamRequestController.getMyTeamRequests);

// PLAYER / CAPTAIN: duyệt, từ chối hoặc hủy đơn / lời mời
// Body: { "action": "ACCEPT" | "REJECT" | "CANCEL" }
router.patch(
  "/:id/respond",
  verifyToken,
  teamRequestController.respondToTeamRequest,
);

export default router;
