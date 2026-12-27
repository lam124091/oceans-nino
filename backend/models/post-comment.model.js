import mongoose from "mongoose";

import { REVIEW_STATUSES } from "../constants/enums.js";

const postCommentSchema = new mongoose.Schema(
  {
    postId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Post",
      required: true,
    },
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Player",
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    // Tùy chọn trả lời bình luận (comment gốc để null; Service nên khóa độ sâu 1 cấp nếu muốn gọn)
    parentCommentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PostComment",
      default: null,
    },
    likeCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    // Xóa mềm để không làm gãy mạch reply khi bình luận cha bị xóa
    status: {
      type: String,
      enum: REVIEW_STATUSES,
      default: "ACTIVE",
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

// Load bình luận của 1 bài theo thứ tự thời gian (cũ -> mới)
postCommentSchema.index({ postId: 1, status: 1, createdAt: 1 });

// Load nhanh các reply của 1 bình luận cha
postCommentSchema.index({ parentCommentId: 1, status: 1, createdAt: 1 });

const PostComment = mongoose.model("PostComment", postCommentSchema);
export default PostComment;
