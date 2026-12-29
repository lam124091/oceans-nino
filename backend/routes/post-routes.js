import express from "express";

import * as postController from "../controllers/postController.js";
import optionalVerifyToken from "../middlewares/optionalVerifyToken.js";
import verifyToken from "../middlewares/verifyToken.js";

const router = express.Router();

// Public / optional auth (có login thì gắn likedByMe và cho xem comment bài TEAM nếu là thành viên)
router.get("/", optionalVerifyToken, postController.getCommunityFeed);
router.get(
  "/:postId/comments",
  optionalVerifyToken,
  postController.getComments,
);

// Protected routes
router.post("/", verifyToken, postController.createPost);
router.post("/:postId/like", verifyToken, postController.toggleLikePost);
router.post("/:postId/comments", verifyToken, postController.createComment);

export default router;
