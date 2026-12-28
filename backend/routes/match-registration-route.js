import express from "express";

import * as matchRegistrationController from "../controllers/matchRegistrationController.js";
import verifyToken from "../middlewares/verifyToken.js";

const router = express.Router();

// AUTH (Captain): phản hồi 1 dòng MatchRegistration (không cần matchRequestId trên URL)
// Body: { "action": "ACCEPT" | "DECLINE" | "CANCEL" }
router.patch(
  "/:id/respond",
  verifyToken,
  matchRegistrationController.respondToRegistration,
);

export default router;
