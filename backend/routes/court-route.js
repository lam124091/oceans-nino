import express from "express";

// import { createCourt } from "../controllers/courtController.js";
import requirePermission from "../middlewares/requirePermission.js";
import verifyToken from "../middlewares/verifyToken.js";

const router = express.Router();

// router.post("/", verifyToken, requirePermission("court:manage"), createCourt);

export default router;
