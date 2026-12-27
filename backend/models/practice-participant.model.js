import mongoose from "mongoose";

import {
  PRACTICE_PARTICIPANT_STATUSES,
  PRACTICE_PARTICIPANT_TYPES,
} from "../constants/enums.js";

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
      enum: PRACTICE_PARTICIPANT_TYPES,
      required: true,
    },
    // tham gia thì status = "JOINED", từ chối hoặc k bấm hoặc bấm xong hủy thì status = "DECLINED"
    status: {
      type: String,
      enum: PRACTICE_PARTICIPANT_STATUSES,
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
