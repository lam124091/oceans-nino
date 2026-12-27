import express from "express";

import {
  getMyProfile,
  getPlayerById,
  searchPlayers,
  updateMyProfile,
} from "../controllers/playerController.js";
import requirePermission from "../middlewares/requirePermission.js";
import verifyToken from "../middlewares/verifyToken.js";

const router = express.Router();

// Đặt /me trước /:id để Express không hiểu nhầm "me" là :id
router.get("/me", verifyToken, getMyProfile);
router.patch(
  "/me",
  verifyToken,
  requirePermission("player:update_profile"),
  updateMyProfile,
);

router.get("/", verifyToken, searchPlayers);
router.get("/:id", verifyToken, getPlayerById);

export default router;
