import mongoose from "mongoose";

const scoreSubmissionSchema = new mongoose.Schema(
  {
    scoreA: {
      type: Number,
      required: true,
      min: 0,
    },
    scoreB: {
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
    note: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
  },
  { _id: false },
);

export default scoreSubmissionSchema;
