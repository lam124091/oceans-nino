import mongoose from "mongoose";

const postLikeSchema = new mongoose.Schema(
  {
    postId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Post",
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

// Chặn 1 người chơi thả tim trùng 2 lần cho cùng 1 bài viết
postLikeSchema.index({ postId: 1, playerId: 1 }, { unique: true });

// Lấy danh sách bài viết một người chơi đã thích
postLikeSchema.index({ playerId: 1, createdAt: -1 });

const PostLike = mongoose.model("PostLike", postLikeSchema);
export default PostLike;
