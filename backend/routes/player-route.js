import express from "express";

// import { updateMyProfile } from "../controllers/playerController.js";
import requirePermission from "../middlewares/requirePermission.js";
import verifyToken from "../middlewares/verifyToken.js";

const router = express.Router();

// router.patch(
//   "/me",
//   verifyToken,
//   requirePermission("player:update_profile"),
//   updateMyProfile,
// );

export default router;
