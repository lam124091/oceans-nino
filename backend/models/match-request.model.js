import mongoose from "mongoose";

import {
  MATCH_FORMATS,
  MATCH_REQUEST_STATUSES,
  MATCH_REQUEST_VISIBILITIES,
  MATCH_SKILL_LEVELS,
} from "../constants/enums.js";

// Gộp chỉ định đội đối thủ và đăng post tìm đối thủ
// Flow có thể 1 trong 2 hoặc kết hợp cả 2 (DIRECT + PUBLIC)
const matchRequestSchema = new mongoose.Schema(
  {
    // Đội đại diện tạo kèo
    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
      required: true,
    },
    // Lưu vết người tạo (Captain hoặc đội phó — chỉ có thể tạo kèo cho chính đội mình)
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Player",
      required: true,
    },
    // Đổi DIRECT -> PUBLIC KHÔNG hủy các lời mời INVITED đang chờ
    visibility: {
      type: String,
      enum: MATCH_REQUEST_VISIBILITIES,
      required: true,
    },
    matchFormat: {
      type: String,
      enum: MATCH_FORMATS,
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
      // cái này giống team level bên team model chưa có
      type: String,
      enum: MATCH_SKILL_LEVELS,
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
      enum: MATCH_REQUEST_STATUSES,
      default: "OPEN",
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
