import mongoose from "mongoose";

import {
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  PAYMENT_TYPES,
} from "../constants/enums.js";

const paymentSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
    },
    // Phân biệt đợt tiền: trả đủ 1 lần, tiền cọc 30%, hay phần còn lại 70%
    paymentType: {
      type: String,
      enum: PAYMENT_TYPES,
      default: "FULL",
      required: true,
    },
    // Cặp amount + currency (Money pattern)
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      enum: ["VND"],
      default: "VND",
      required: true,
    },
    method: {
      type: String,
      enum: PAYMENT_METHODS,
      required: true,
    },
    status: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: "PENDING",
      required: true,
    },
    // Mã giao dịch giả lập (vd: TXN-VNP-20261228-9K2D) — KHÔNG đặt default: null để tránh lỗi E11000
    transactionRef: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
    paidAt: {
      type: Date,
      default: null,
    },
    refundedAt: {
      type: Date,
      default: null,
    },
    // Hỗ trợ chính sách hoàn tiền sau khi đã CONFIRMED (trả FULL hủy -> 70% amount; Admin/Chủ sân hủy -> 100% amount)
    refundAmount: {
      type: Number,
      min: 0,
      default: 0,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
  },
  {
    timestamps: true,
  },
);

// Chặn trả đúp cùng 1 đợt (vd: 2 lần DEPOSIT PAID), nhưng vẫn cho phép 1 DEPOSIT + 1 REMAINING
paymentSchema.index(
  { bookingId: 1, paymentType: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "PAID" },
  },
);
// Lấy các lần thanh toán của 1 đơn đặt sân (mới nhất lên đầu)
paymentSchema.index({ bookingId: 1, createdAt: -1 });
// Admin lọc giao dịch theo trạng thái
paymentSchema.index({ status: 1, createdAt: -1 });
// Admin đối soát doanh thu theo ngày thu tiền thực tế (khớp getRevenueSummary)
paymentSchema.index({ status: 1, paidAt: -1 });

const Payment = mongoose.model("Payment", paymentSchema);
export default Payment;

// import mongoose from "mongoose";

// const paymentSchema = new mongoose.Schema(
//   {
//     // Mã giao dịch giả lập (vd: TXN-20261225-9K2D)
//     transactionCode: {
//       type: String,
//       required: true,
//       unique: true,
//       trim: true,
//     },
//     bookingId: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "Booking",
//       required: true,
//     },
//     // Lưu trực tiếp playerId để query lịch sử giao dịch ở menu Avatar không phải join qua Booking ????
//     playerId: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "Player",
//       required: true,
//     },
//     // Cặp amount + currency (Money pattern)
//     amount: {
//       type: Number,
//       required: true,
//       min: 0,
//     },
//     currency: {
//       type: String,
//       enum: ["VND"],
//       default: "VND",
//     },
//     method: {
//       type: String,
//       enum: ["VNPAY", "MOMO", "COD"],
//       required: true,
//     },
//     // MOCK: giả lập cổng thanh toán online; OFFLINE: thu tiền mặt tại sân
//     provider: {
//       type: String,
//       enum: ["MOCK", "OFFLINE"],
//       required: true,
//     },
//     status: {
//       type: String,
//       enum: ["PENDING", "PAID", "FAILED", "CANCELLED", "REFUNDED"],
//       default: "PENDING",
//     },
//     paidAt: {
//       type: Date,
//       default: null,
//     },
//     refundedAt: {
//       type: Date,
//       default: null,
//     },
//     failureReason: {
//       type: String,
//       trim: true,
//       maxlength: 300,
//       default: "",
//     },
//     note: {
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

// // Khóa cứng DB: 1 Booking KHÔNG BAO GIỜ có 2 giao dịch PAID (nhưng vẫn cho phép nhiều lần FAILED để thử lại)
// paymentSchema.index(
//   { bookingId: 1 },
//   {
//     unique: true,
//     partialFilterExpression: { status: "PAID" },
//   },
// );
// // Lịch sử giao dịch cá nhân (menu Avatar)
// paymentSchema.index({ playerId: 1, createdAt: -1 });
// // Xem toàn bộ các lần thử thanh toán của 1 đơn đặt sân
// paymentSchema.index({ bookingId: 1, createdAt: -1 });
// // Admin thống kê doanh thu đặt sân theo ngày/tháng
// paymentSchema.index({ status: 1, paidAt: -1 });

// const Payment = mongoose.model("Payment", paymentSchema);
// export default Payment;
