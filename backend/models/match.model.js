import mongoose from "mongoose";

import {
  MATCH_FORMATS,
  MATCH_SKILL_LEVELS,
  MATCH_STATUSES,
} from "../constants/enums.js";
import resultSchema from "./schemas/match-result.schema.js";

const matchSchema = new mongoose.Schema(
  {
    teamAId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
      required: true,
    },
    teamBId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
      required: true,
    },
    matchRequestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MatchRequest",
      default: null,
    },
    // Bản chụp (snapshot) tại thời điểm chốt trận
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
      type: String,
      enum: MATCH_SKILL_LEVELS,
      default: "AMATEUR",
    },
    status: {
      type: String,
      enum: MATCH_STATUSES,
      default: "SCHEDULED",
    },
    result: {
      type: resultSchema,
      default: () => ({}),
    },
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Account",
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
  },
);

// Khóa cứng DB: 1 MatchRequest chỉ đẻ tối đa 1 Match dù 2 bên bấm trùng mili-giây
matchSchema.index(
  { matchRequestId: 1 },
  {
    unique: true,
    partialFilterExpression: { matchRequestId: { $type: "objectId" } },
  },
);
matchSchema.index({ teamAId: 1, status: 1, startTime: -1 });
matchSchema.index({ teamBId: 1, status: 1, startTime: -1 });

const Match = mongoose.model("Match", matchSchema);
export default Match;
