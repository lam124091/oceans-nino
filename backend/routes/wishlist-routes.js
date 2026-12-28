import express from "express";

import * as wishlistController from "../controllers/wishlistController.js";
import verifyToken from "../middlewares/verifyToken.js";

const router = express.Router();

router.use(verifyToken);

// Lấy danh sách sân đã lưu
router.get("/", wishlistController.getMyWishlist);

// Lưu / bỏ lưu sân
router.post("/courts/:courtId", wishlistController.addCourtToWishlist);
router.delete("/courts/:courtId", wishlistController.removeCourtFromWishlist);

export default router;
