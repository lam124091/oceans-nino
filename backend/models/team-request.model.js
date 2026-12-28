import mongoose from "mongoose";

import {
  TEAM_REQUEST_STATUSES,
  TEAM_REQUEST_TYPES,
} from "../constants/enums.js";

// Gộp JOIN_REQUEST và INVITE thành 1 model duy nhất
const teamRequestSchema = new mongoose.Schema(
  {
    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
      required: true,
      index: true,
    },
    playerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Player",
      required: true,
      index: true,
    },
    // JOIN_REQUEST: Player chủ động xin vào đội
    // INVITE: Captain (hoặc đội phó) chủ động mời Player
    type: {
      type: String,
      enum: TEAM_REQUEST_TYPES,
      required: true,
    },
    // Lưu playerId của người gửi lời mời khi type === "INVITE" (null nếu là JOIN_REQUEST)
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Player",
      default: null,
    },
    message: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
    status: {
      type: String,
      enum: TEAM_REQUEST_STATUSES,
      default: "PENDING",
    },
    // Lưu playerId của người chấp nhận / từ chối / hủy
    respondedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Player",
      default: null,
    },
    respondedAt: {
      type: Date,
      default: null,
    },
    // Hạn chót cho lời mời (tùy chọn — không gắn TTL index để tránh bị xóa mất lịch sử)
    expiresAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

// Chống spam đơn trùng đang PENDING trên từng chiều (JOIN_REQUEST và INVITE không đè nhau)
// Các đơn đã ACCEPTED / REJECTED / CANCELLED không nằm trong index nên sau này vẫn gửi lại bình thường
teamRequestSchema.index(
  { teamId: 1, playerId: 1, type: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "PENDING" },
  },
);

const TeamRequest = mongoose.model("TeamRequest", teamRequestSchema);
export default TeamRequest;
