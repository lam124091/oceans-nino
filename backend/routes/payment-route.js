import express from "express";

import {
  getRevenueSummary,
  markCodPaymentPaid,
  payRemainingBalance,
} from "../controllers/paymentController.js";
import { requirePermission } from "../middlewares/requirePermission.js";
import verifyToken from "../middlewares/verifyToken.js";

const router = express.Router();

router.post("/:bookingId/pay-remaining", verifyToken, payRemainingBalance);
router.patch(
  "/:paymentId/mark-cod-paid",
  verifyToken,
  requirePermission("booking:manage"),
  markCodPaymentPaid,
);
router.get(
  "/revenue-summary",
  verifyToken,
  requirePermission("revenue:view"),
  getRevenueSummary,
);

export default router;
