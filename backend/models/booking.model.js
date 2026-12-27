import mongoose from "mongoose";

import { BOOKING_STATUSES, BOOKING_TYPES } from "../constants/enums.js";
import contactInfoSchema from "./schemas/contact-info.schema.js";

const bookingSchema = new mongoose.Schema(
  {
    courtId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Court",
      required: true,
    },
    bookedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Player",
      required: true,
    },
    // Mục đích thuê sân (dùng 1 API đặt sân duy nhất)
    type: {
      type: String,
      enum: BOOKING_TYPES,
      default: "CASUAL",
      required: true,
    },
    // Chỉ điền 1 trong 2 khi type là PRACTICE hoặc MATCH; để null khi CASUAL
    practiceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Practice",
      default: null,
    },
    // Đặt sân giữ chỗ trước khi kèo MatchRequest chốt thành Match
    matchRequestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MatchRequest",
      default: null,
    },
    matchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Match",
      default: null,
    },
    // Validate tối đa ở Service theo loại sân (3x3 / 5x5)
    playerCount: {
      type: Number,
      min: 1,
      default: null,
    },
    startTime: {
      type: Date,
      required: true,
    },
    endTime: {
      type: Date,
      required: true,
    },
    pricePerHourSnapshot: {
      type: Number,
      required: true,
      min: 0,
    },
    // --- Snapshot mã giảm giá (để hóa đơn cũ không bị nhảy sai tiền khi Admin sửa/tắt mã) ---
    promotionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Promotion",
      default: null,
    },
    promotionCodeSnapshot: {
      type: String,
      trim: true,
      uppercase: true,
      default: null,
    },
    discountAmount: {
      type: Number,
      min: 0,
      default: 0,
    },
    // Tổng tiền cuối cùng phải trả (đã trừ discountAmount)
    totalPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    // Embedded Value Object: để null thì Mongoose bỏ qua required bên trong
    contactInfo: {
      type: contactInfoSchema,
      default: null,
    },
    // Admin/Chủ sân duyệt trước khi mở thanh toán nên default là PENDING_APPROVAL
    status: {
      type: String,
      enum: BOOKING_STATUSES,
      default: "PENDING_APPROVAL",
      required: true,
    },
    // Chỉ đặt khi PENDING_PAYMENT (không gắn TTL index để giữ lịch sử)
    expiresAt: {
      type: Date,
      default: null,
    },
    // Người duyệt đơn (ref Account để sau này Court Owner dùng chung được)
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Account",
      default: null,
    },
    approvedAt: { type: Date, default: null },
    // Ref Account để dùng chung khi Player tự hủy hoặc Admin hủy
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Account",
      default: null,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    cancelReason: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    id: false,
  },
);

// Tính động tổng số giờ thuê cho UI kiểu vé máy bay, không lưu thừa trong DB
bookingSchema.virtual("durationHours").get(function () {
  if (!this.startTime || !this.endTime) return null;
  return Number(((this.endTime - this.startTime) / 3600000).toFixed(2));
});

// Chống đặt trùng khung giờ sân (chặn cả PENDING_APPROVAL, PENDING_PAYMENT, CONFIRMED)
bookingSchema.index({ courtId: 1, status: 1, startTime: 1, endTime: 1 });
// Lịch sử đặt sân của người chơi
bookingSchema.index({ bookedBy: 1, createdAt: -1 });
// Đếm nhanh số lượt 1 người chơi đã dùng 1 mã giảm giá
bookingSchema.index({ bookedBy: 1, promotionId: 1, status: 1 });
// Kiểm tra nhanh đơn active trên trang Chi tiết buổi tập / kèo / trận đấu
bookingSchema.index({ practiceId: 1, status: 1 });
bookingSchema.index({ matchRequestId: 1, status: 1 });
bookingSchema.index({ matchId: 1, status: 1 });
// Cron quét quá hạn PENDING_PAYMENT và cron quét đơn cọc chưa đóng nốt 70% trước startTime 15p
bookingSchema.index({ status: 1, expiresAt: 1 });
bookingSchema.index({ status: 1, startTime: 1 });

const Booking = mongoose.model("Booking", bookingSchema);
export default Booking;

// import mongoose from "mongoose";

// const bookingSchema = new mongoose.Schema(
//   {
//     courtId: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "Court",
//       required: true,
//     },
//     bookedBy: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "Player",
//       required: true,
//     },
//     // Giữ null khi đặt sân lẻ bình thường (hệ thống không tạo Match, không ghi kết quả)
//     practiceId: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "Practice",
//       default: null,
//     },
//     matchId: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "Match",
//       default: null,
//     },
//     startTime: {
//       type: Date,
//       required: true,
//     },
//     endTime: {
//       type: Date,
//       required: true,
//     },
//     // Chụp lại đơn giá tại thời điểm đặt để Admin sửa giá sân sau này không làm lệch hóa đơn cũ
//     pricePerHourSnapshot: {
//       type: Number,
//       required: true,
//       min: 0,
//     },
//     totalPrice: {
//       type: Number,
//       required: true,
//       min: 0,
//     },
//     paymentMethod: {
//       type: String,
//       enum: ["VNPAY", "MOMO", "COD"],
//       required: true,
//     },
//     // PENDING_PAYMENT: đang giữ slot tạm 10-15p chờ bấm xác nhận trên trang VNPay/MoMo giả lập
//     // CONFIRMED: đã chốt giữ sân (COD chốt ngay; online chốt sau khi Payment = PAID)
//     // EXPIRED: quá expiresAt mà chưa thanh toán -> tự nhả sân
//     status: {
//       type: String,
//       enum: ["PENDING_PAYMENT", "CONFIRMED", "CANCELLED", "EXPIRED"],
//       required: true,
//     },
//     // Chỉ có giá trị khi status === "PENDING_PAYMENT" (không gắn TTL index để giữ lịch sử)
//     expiresAt: {
//       type: Date,
//       default: null,
//     },
//     // Ref Account để dùng chung được cho cả Player tự hủy lẫn Admin hủy sân do sự cố
//     cancelledBy: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "Account",
//       default: null,
//     },
//     cancelledAt: {
//       type: Date,
//       default: null,
//     },
//     cancelReason: {
//       type: String,
//       trim: true,
//       maxlength: 300,
//       default: "",
//     },
//   },
//   {
//     timestamps: true,
//   },
// );

// // Check trùng khung giờ sân nhanh: status === "CONFIRMED" hoặc ("PENDING_PAYMENT" && expiresAt > now)
// bookingSchema.index({ courtId: 1, status: 1, startTime: 1, endTime: 1 });
// // Load lịch sử đặt sân trong menu Avatar của Player
// bookingSchema.index({ bookedBy: 1, createdAt: -1 });
// // Quét các đơn PENDING_PAYMENT quá hạn để chuyển sang EXPIRED
// bookingSchema.index({ status: 1, expiresAt: 1 });

// const Booking = mongoose.model("Booking", bookingSchema);
// export default Booking;
