import express from "express";

import {
  createCourt,
  deleteCourt,
  getCourtById,
  getCourts,
  updateCourt,
} from "../controllers/courtController.js";
import requirePermission from "../middlewares/requirePermission.js";
import verifyToken from "../middlewares/verifyToken.js";

const router = express.Router();

// GET COURTS (Public)
router.get("/", getCourts);

// GET COURT DETAIL (Public)
router.get("/:id", getCourtById);

// CREATE COURT (Admin)
router.post("/", verifyToken, requirePermission("court:manage"), createCourt);

// UPDATE COURT (Admin)
router.patch(
  "/:id",
  verifyToken,
  requirePermission("court:manage"),
  updateCourt,
);

// DELETE COURT - SOFT DELETE (Admin)
router.delete(
  "/:id",
  verifyToken,
  requirePermission("court:manage"),
  deleteCourt,
);

export default router;
