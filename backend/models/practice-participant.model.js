import mongoose from "mongoose";

const practiceParticipantSchema = new mongoose.Schema(
  {
    practiceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Practice",
      required: true,
    },
    playerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Player",
      required: true,
    },
    participantType: {
      type: String,
      enum: ["TEAM_MEMBER", "GUEST"],
      required: true,
    },
    // tham gia thì status = "JOINED", từ chối hoặc k bấm hoặc bấm xong hủy thì status = "DECLINED"
    status: {
      type: String,
      enum: ["JOINED", "DECLINED"],
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

// Một Player chỉ có 1 bản ghi trong 1 buổi tập
practiceParticipantSchema.index(
  { practiceId: 1, playerId: 1 },
  { unique: true },
);
// Đếm nhanh số người JOINED để so với minPlayers / maxPlayers
practiceParticipantSchema.index({ practiceId: 1, status: 1 });
// Hỗ trợ lấy lịch tập của Player & kiểm tra trùng khung giờ
practiceParticipantSchema.index({ playerId: 1, status: 1 });

const PracticeParticipant = mongoose.model(
  "PracticeParticipant",
  practiceParticipantSchema,
);
export default PracticeParticipant;
