import mongoose from "mongoose";

const ratingStatsSchema = new mongoose.Schema(
  {
    avgFairPlay: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    avgPunctuality: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    avgTeamwork: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    avgSkill: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    totalReviews: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    _id: false,
  },
);

export default ratingStatsSchema;
