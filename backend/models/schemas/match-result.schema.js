import mongoose from "mongoose";

import scoreSubmissionSchema from "./score-submission.schema.js";

const resultSchema = new mongoose.Schema(
  {
    // Kết quả do từng bên gửi lên để đối chiếu 2 chiều
    teamASubmission: {
      type: scoreSubmissionSchema,
      default: null,
    },
    teamBSubmission: {
      type: scoreSubmissionSchema,
      default: null,
    },
    finalScoreA: {
      type: Number,
      min: 0,
      default: null,
    },
    finalScoreB: {
      type: Number,
      min: 0,
      default: null,
    },
    winnerTeamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
      default: null,
    },
    // Admin không nhất thiết có hồ sơ Player nên tham chiếu Account
    resolvedByAdminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Account",
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    resolutionNote: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
    confirmedAt: {
      type: Date,
      default: null,
    },
  },
  { _id: false },
);

export default resultSchema;
