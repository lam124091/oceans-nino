import mongoose from "mongoose";

const scoreSubmissionSchema = new mongoose.Schema(
  {
    teamAScore: {
      type: Number,
      required: true,
      min: 0,
    },
    teamBScore: {
      type: Number,
      required: true,
      min: 0,
    },
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Player",
      required: true,
    },
    submittedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false },
);

export default scoreSubmissionSchema;
