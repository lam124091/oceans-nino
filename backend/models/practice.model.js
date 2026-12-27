import mongoose from "mongoose";

import {
  PRACTICE_STATUSES,
  PRACTICE_VISIBILITIES,
} from "../constants/enums.js";

const practiceSchema = new mongoose.Schema(
  {
    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
      required: true,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Player",
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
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
    // Mốc đủ người để bắn chuông thông báo nhắc đi đặt sân
    minPlayers: {
      type: Number,
      required: true,
      min: 1,
    },
    // Tùy chọn: null = không giới hạn (nhập khi mở PUBLIC nếu muốn chặn trần người ngoài)
    maxPlayers: {
      type: Number,
      min: 1,
      default: null,
    },
    // Cờ chống spam chuông khi số người JOINED đã chạm minPlayers
    bookingReminderSent: {
      type: Boolean,
      default: false,
    },
    visibility: {
      type: String,
      enum: PRACTICE_VISIBILITIES,
      default: "TEAM_ONLY",
    },
    // SCHEDULED -> COMPLETED do hệ thống tự xử lý sau endTime; user chỉ thao tác CANCELLED
    status: {
      type: String,
      enum: PRACTICE_STATUSES,
      default: "SCHEDULED",
    },
  },
  {
    timestamps: true,
  },
);

practiceSchema.index({ teamId: 1, startTime: -1 });
practiceSchema.index({ visibility: 1, status: 1, startTime: 1 });
practiceSchema.index({ status: 1, endTime: 1 });

const Practice = mongoose.model("Practice", practiceSchema);
export default Practice;
