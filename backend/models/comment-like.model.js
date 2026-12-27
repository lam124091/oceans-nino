import mongoose from "mongoose";

const commentLikeSchema = new mongoose.Schema(
  {
    commentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PostComment",
      required: true,
    },
    playerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Player",
      required: true,
    },
  },
  {
    // Like chỉ tạo hoặc xóa (unlike), không cần updatedAt
    timestamps: { createdAt: true, updatedAt: false },
  },
);

// Chặn 1 người chơi thả tim trùng 2 lần cho cùng 1 bình luận
commentLikeSchema.index({ commentId: 1, playerId: 1 }, { unique: true });

// Lấy danh sách bình luận một người chơi đã thích (nếu cần)
commentLikeSchema.index({ playerId: 1, createdAt: -1 });

const CommentLike = mongoose.model("CommentLike", commentLikeSchema);
export default CommentLike;
