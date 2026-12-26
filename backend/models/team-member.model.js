import mongoose from "mongoose";

const teamMemberSchema = new mongoose.Schema(
  {
    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
      required: true,
      index: true, // Tăng tốc truy vấn danh sách thành viên & TeamMember.countDocuments({ teamId })
    },
    playerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Player",
      required: true,
      unique: true, // Player 1-1 Team(Member)
    },
    // Trỏ tới Role có scope === "TEAM" ("TEAM_CAPTAIN" hoặc "TEAM_MEMBER")
    // Service bắt buộc kiểm tra role.scope === "TEAM" trước khi ghi (Mongoose ref không tự check)
    roleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Role",
      required: true,
    },
    // Không đặt default để tránh ghi null khi chưa chọn số áo
    jerseyNumber: {
      type: Number,
      min: 0,
      max: 99,
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  },
);

// Không cho 2 thành viên trong cùng 1 đội trùng số áo
// Dùng partialFilterExpression (không dùng sparse) để nhiều người chưa có số áo không bị lỗi E11000
teamMemberSchema.index(
  { teamId: 1, jerseyNumber: 1 },
  {
    unique: true,
    partialFilterExpression: { jerseyNumber: { $type: "number" } },
  },
);

const TeamMember = mongoose.model("TeamMember", teamMemberSchema);
export default TeamMember;
