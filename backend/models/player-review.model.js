import mongoose from "mongoose";

import { REVIEW_STATUSES } from "../constants/enums.js";

const playerReviewSchema = new mongoose.Schema(
  {
    matchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Match",
      required: true,
    },
    reviewerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Player",
      required: true,
    },
    revieweeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Player",
      required: true,
    },

    // --- 4 tiêu chí khớp 1-1 với Player.ratingStats ---
    fairPlay: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    punctuality: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    teamwork: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    skill: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },

    // Nhận xét tùy chọn (chỉ chấm sao cũng được)
    comment: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    // Xóa mềm để Admin ẩn review phá hoại rồi tính lại Player.ratingStats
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

// Chặn người chơi tự chấm điểm chính mình
playerReviewSchema.pre("validate", function () {
  if (
    this.reviewerId &&
    this.revieweeId &&
    String(this.reviewerId) === String(this.revieweeId)
  ) {
    this.invalidate("revieweeId", "Player cannot review themselves");
  }
});

// --- Indexes ---
// Khóa cứng: trong 1 trận, A chỉ được chấm B đúng 1 lần
// (cả 3 field đều required nên không cần sparse hay partialFilterExpression)
playerReviewSchema.index(
  { matchId: 1, reviewerId: 1, revieweeId: 1 },
  { unique: true },
);

// Load danh sách review trên profile của 1 người chơi & phục vụ aggregate tính lại ratingStats
playerReviewSchema.index({ revieweeId: 1, status: 1, createdAt: -1 });

// Kiểm tra nhanh A đã chấm những ai trong trận X (để FE disable nút Đánh giá)
playerReviewSchema.index({ matchId: 1, reviewerId: 1 });

const PlayerReview = mongoose.model("PlayerReview", playerReviewSchema);
export default PlayerReview;
