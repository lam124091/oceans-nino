import mongoose from "mongoose";

import { PLAYER_POSITIONS, PLAYER_SKILL_LEVELS } from "../constants/enums.js";
import ratingStatsSchema from "./schemas/rating-stats.schema.js";

const playerSchema = new mongoose.Schema(
  {
    // Player has-a User (1 - 0..1)
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    // --- Chuyên môn & Thể hình ---
    primaryPosition: {
      type: String,
      enum: PLAYER_POSITIONS,
      default: null,
    },
    secondaryPosition: {
      type: String,
      enum: PLAYER_POSITIONS,
      default: null,
    },
    skillLevel: {
      type: String,
      enum: PLAYER_SKILL_LEVELS,
      default: null,
    },
    heightCm: {
      type: Number,
      min: 100,
      max: 250,
      default: null,
    },
    weightKg: {
      type: Number,
      min: 30,
      max: 200,
      default: null,
    },
    // dominantHand: {
    //   type: String,
    //   enum: ["RIGHT", "LEFT", "BOTH"],
    //   default: null,
    // },
    // preferredArea: {
    //   type: String,
    //   trim: true,
    //   default: null,
    // },
    bio: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
    isLookingForTeam: {
      type: Boolean,
      default: false,
    }, // Cờ Free Agent (không phải khóa chống vào 2 đội)

    // --- Đánh giá uy tín (tính sẵn từ collection PlayerReview) ---
    ratingStats: {
      type: ratingStatsSchema,
      default: () => ({}),
    },

    // --- Thống kê hoạt động (chỉ tính Match thực tế, không tính đặt sân lẻ/tập đội) ---
    matchesPlayed: {
      type: Number,
      default: 0,
      min: 0,
    },
    noShowCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  },
);

const Player = mongoose.model("Player", playerSchema);
export default Player;
