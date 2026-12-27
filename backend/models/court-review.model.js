import mongoose from "mongoose";

import { REVIEW_STATUSES } from "../constants/enums.js";
import mediaItemSchema from "./schemas/media-item.schema.js";

const courtReviewSchema = new mongoose.Schema(
  {
    courtId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Court",
      required: true,
    },
    playerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Player",
      required: true,
    },
    // Khóa cứng: mỗi đơn đặt sân chỉ được đánh giá đúng 1 lần
    // (required nên không cần sparse, không cần partialFilterExpression)
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
      unique: true,
    },

    // --- 3 tiêu chí khớp với court-rating-stats.schema.js ---
    facility: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    cleanliness: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    service: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    // Tự tính trung bình từ 3 tiêu chí trên trong pre("validate") để tránh FE gửi lệch số
    overall: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },

    // Nội dung bình luận (tùy chọn nếu chỉ chấm sao)
    comment: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    // Ảnh / video kèm đánh giá (tái sử dụng { url, publicId, type } từ Post)
    media: {
      type: [mediaItemSchema],
      default: [],
    },

    // Xóa mềm để Admin ẩn review rác/vi phạm rồi tính lại Court.ratingStats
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

// Tự tính điểm overall trước khi validate khi gọi .create() / .save()
// (khi sửa review ở Service nên dùng findById -> save() thay vì findByIdAndUpdate)
courtReviewSchema.pre("validate", function () {
  if (
    Number.isFinite(this.facility) &&
    Number.isFinite(this.cleanliness) &&
    Number.isFinite(this.service)
  ) {
    this.overall =
      Math.round(((this.facility + this.cleanliness + this.service) / 3) * 10) /
      10;
  }
});

// --- Indexes ---
// Load danh sách đánh giá ở trang Chi tiết sân (mới nhất trước)
courtReviewSchema.index({ courtId: 1, status: 1, createdAt: -1 });

// Lịch sử đánh giá của 1 người chơi
courtReviewSchema.index({ playerId: 1, createdAt: -1 });

// Nếu ý bạn là "1 người / 1 sân chỉ được review 1 lần TRỌN ĐỜI" (thay vì 1 lần / 1 booking)
// thì bỏ unique ở bookingId và mở index dưới đây:
// courtReviewSchema.index(
//   { courtId: 1, playerId: 1 },
//   {
//     unique: true,
//     partialFilterExpression: { status: "ACTIVE" },
//   },
// );

const CourtReview = mongoose.model("CourtReview", courtReviewSchema);
export default CourtReview;
