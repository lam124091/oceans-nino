import mongoose from "mongoose";

const matchRegistrationSchema = new mongoose.Schema(
  {
    matchRequestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MatchRequest",
      required: true,
    },
    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
      required: true,
    },
    // INVITED: Captain A chủ động mời; APPLIED: đội khác tự bấm đăng ký trên kèo PUBLIC
    type: {
      type: String,
      enum: ["INVITED", "APPLIED"],
      required: true,
    },
    // Lưu playerId của người thực hiện (Captain A nếu INVITED, Captain đối thủ nếu APPLIED)
    registeredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Player",
      required: true,
    },
    // type = INVITED khởi tạo là INVITED; type = APPLIED khởi tạo là JOINED
    status: {
      type: String,
      enum: [
        "INVITED",
        "JOINED",
        "CONFIRMED",
        "DECLINED",
        "NOT_SELECTED",
        "CANCELLED",
      ],
      required: true,
    },
    // null khi hệ thống tự chuyển sang NOT_SELECTED hoặc CANCELLED
    respondedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Player",
      default: null,
    },
    respondedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

// Một đội chỉ có 1 bản ghi trong 1 kèo đấu
matchRegistrationSchema.index(
  { matchRequestId: 1, teamId: 1 },
  { unique: true },
);
matchRegistrationSchema.index({ matchRequestId: 1, status: 1 });
matchRegistrationSchema.index({ teamId: 1, status: 1 });

const MatchRegistration = mongoose.model(
  "MatchRegistration",
  matchRegistrationSchema,
);
export default MatchRegistration;
