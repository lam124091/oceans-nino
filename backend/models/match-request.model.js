import mongoose from "mongoose";

// Chỉ định đội đối thủ or đăng post tìm đối thủ or kết hợp cả 2 (DIRECT + PUBLIC)
const matchRequestSchema = new mongoose.Schema(
  {
    // Đội đại diện tạo kèo (Captain hoặc đội phó) — chỉ có thể tạo kèo cho chính đội mình
    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
      required: true,
    },
    // Lưu vết người tạo (bây giờ là Cap)
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Player",
      required: true,
    },
    // Đổi DIRECT -> PUBLIC KHÔNG hủy các lời mời INVITED đang chờ
    visibility: {
      type: String,
      enum: ["DIRECT", "PUBLIC"],
      required: true,
    },
    matchFormat: {
      type: String,
      enum: ["3x3", "5x5"],
      required: true,
    },
    startTime: {
      type: Date,
      required: true,
    },
    endTime: {
      type: Date,
      required: true,
    },
    location: {
      type: String,
      required: true,
      trim: true,
    },
    courtId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Court",
      default: null,
    },
    skillLevel: {
      type: String,
      enum: ["BEGINNER", "AMATEUR", "INTERMEDIATE", "ADVANCED"],
      default: "AMATEUR",
    },
    note: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    // Hạn cuối nhận đăng ký / hết hạn lời mời (không gắn TTL index để giữ lịch sử)
    expiresAt: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ["OPEN", "MATCHED", "EXPIRED", "CANCELLED"],
      default: "OPEN",
    },
    // Gán khi kèo đã chốt tạo Match chính thức (luồng 1 bước)
    matchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Match",
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

matchRequestSchema.index({ status: 1, visibility: 1, expiresAt: 1 });
matchRequestSchema.index({ teamId: 1, createdAt: -1 });

const MatchRequest = mongoose.model("MatchRequest", matchRequestSchema);
export default MatchRequest;
