// Schema con nhúng danh sách điểm danh của các thành viên tham gia trận đấu (Match)
import mongoose from "mongoose";

const matchParticipantSchema = new mongoose.Schema(
  {
    playerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Player",
      required: true,
    },
    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
      required: true,
    },
    status: {
      type: String,
      enum: ["PLAYED", "NO_SHOW"],
      default: "PLAYED",
    },
  },
  { _id: false },
);

export default matchParticipantSchema;
