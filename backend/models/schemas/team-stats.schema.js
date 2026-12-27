import mongoose from "mongoose";

// Subdocument thống kê chỉ tính Team Match chính thức đã được 2 Captain chốt kết quả
const teamStatsSchema = new mongoose.Schema(
  {
    matchesPlayed: { type: Number, default: 0, min: 0 },
    wins: { type: Number, default: 0, min: 0 },
    losses: { type: Number, default: 0, min: 0 },
    draws: { type: Number, default: 0, min: 0 },
  },
  { _id: false },
);

export default teamStatsSchema;
