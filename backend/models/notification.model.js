import mongoose from "mongoose";

import {
  NOTIFICATION_TARGET_TYPES,
  NOTIFICATION_TYPES,
} from "../constants/enums.js";

export { NOTIFICATION_TYPES };

const notificationSchema = new mongoose.Schema(
  {
    // Người nhận — ref "Account" (khớp req.accountId)
    // Dùng chung 1 chuông cho Player, Admin (vd: duyệt Booking) và Court Owner / Organizer sau này
    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Account",
      required: true,
    },

    // Người gây ra hành động — ref "User" để .populate("actorId", "name avatar") lấy thẳng tên & ảnh
    // Để null khi thông báo do hệ thống / cron job tự bắn (vd: trận sắp diễn ra, booking hết hạn)
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    type: {
      type: String,
      enum: NOTIFICATION_TYPES,
      required: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },

    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },

    // Liên kết đa hình về đối tượng gốc (gọn hơn việc giữ 7-8 cột ref ...Id đều null)
    targetType: {
      type: String,
      enum: NOTIFICATION_TARGET_TYPES,
      default: "SYSTEM",
      required: true,
    },

    // Không gắn ref cứng vì phụ thuộc targetType
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },

    // Đường dẫn điều hướng sẵn cho Frontend (vd: "/practices/...", "/posts/...", "/bookings/...")
    actionUrl: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },

    // Khóa chống bắn trùng (vd: cron nhắc trận sắp tới, hoặc user like/unlike/like spam)
    // KHÔNG đặt default: null và KHÔNG truyền null (bỏ trống / undefined) để sparse unique bỏ qua
    // Ví dụ: "MATCH_UPCOMING_2H:<matchId>:<accountId>" | "POST_LIKED:<postId>:<actorUserId>"
    dedupeKey: {
      type: String,
      trim: true,
    },

    isRead: {
      type: Boolean,
      default: false,
      required: true,
    },

    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

// --- Indexes ---
// 1. Lấy danh sách thông báo trong chuông (mới nhất lên đầu)
notificationSchema.index({ recipientId: 1, createdAt: -1 });

// 2. Đếm số chưa đọc (badge đỏ trên icon chuông) & lọc tab "Chưa đọc"
notificationSchema.index({ recipientId: 1, isRead: 1, createdAt: -1 });

// 3. Chống tạo trùng thông báo có cùng dedupeKey
notificationSchema.index({ dedupeKey: 1 }, { unique: true, sparse: true });

// Tùy chọn khi lên production (tự xóa thông báo cũ sau 90 ngày — tạm comment để không mất data lúc demo):
// notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });

const Notification = mongoose.model("Notification", notificationSchema);
export default Notification;
