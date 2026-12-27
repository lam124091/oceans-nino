import mongoose from "mongoose";

import { DISCOUNT_TYPES } from "../constants/enums.js";

const promotionSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
      maxlength: 50,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
    discountType: {
      type: String,
      enum: DISCOUNT_TYPES,
      required: true,
    },
    discountValue: {
      type: Number,
      required: true,
      min: 0,
    },
    // Mức giảm tối đa (chủ yếu dùng khi discountType === "PERCENT")
    maxDiscountAmount: {
      type: Number,
      min: 0,
      default: null,
    },
    // Giá trị đơn tối thiểu để áp dụng mã
    minOrderValue: {
      type: Number,
      min: 0,
      default: 0,
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    // Tổng số lượt phát hành trên toàn hệ thống (null = không giới hạn)
    usageLimit: {
      type: Number,
      min: 1,
      default: null,
    },
    // Số lượt đã sử dụng (cập nhật nguyên tử bằng $inc trong Transaction tạo Booking)
    usedCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    // Số lượt tối đa mỗi người chơi được dùng (đếm trực tiếp trên Booking, không tách bảng phụ)
    usageLimitPerUser: {
      type: Number,
      min: 1,
      default: 1,
    },
    // Để trống [] = áp dụng cho tất cả sân; có ID = chỉ áp dụng cho các sân đó
    applicableCourtIds: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Court" }],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Account",
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

// Kiểm tra logic ngày hiệu lực và % giảm giá
promotionSchema.pre("validate", function () {
  if (this.startDate && this.endDate && this.endDate <= this.startDate) {
    this.invalidate("endDate", "endDate must be later than startDate");
  }
  if (this.discountType === "PERCENT" && this.discountValue > 100) {
    this.invalidate("discountValue", "Percent discount cannot exceed 100");
  }
});

// Lấy nhanh danh sách mã đang hoạt động & còn hạn để hiển thị ở popup "Chọn mã"
promotionSchema.index({ isActive: 1, startDate: 1, endDate: 1 });

const Promotion = mongoose.model("Promotion", promotionSchema);
export default Promotion;
