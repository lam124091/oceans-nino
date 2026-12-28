import mongoose from "mongoose";

import { SKILL_LEVELS, TEAM_STATUSES } from "../constants/enums.js";
import addressSchema from "./schemas/address.schema.js";
import teamStatsSchema from "./schemas/team-stats.schema.js";

const teamSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    logo: {
      type: String,
      default: null,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    // Trình độ chung của đội — dùng làm giá trị mặc định khi tạo MatchRequest (không ràng buộc cứng)
    skillLevel: {
      type: String,
      enum: SKILL_LEVELS,
      default: "AMATEUR",
    },
    // Tái sử dụng Value Object addressSchema (Embed 1-1, không tạo collection riêng)
    area: {
      type: addressSchema,
      default: null,
    },
    // Công tắc đang tuyển người (chỉ có ý nghĩa khi status === "ACTIVE")
    isRecruiting: {
      type: Boolean,
      default: true,
    },
    // Soft delete: giải tán đội chỉ đổi trạng thái để không gãy lịch sử ở Match
    status: {
      type: String,
      enum: TEAM_STATUSES,
      default: "ACTIVE",
    },
    disbandedAt: {
      type: Date,
      default: null,
    },
    // Tùy chọn mở rộng cho giai đoạn Tournament (đủ điều kiện mới duyệt lên CLB)
    // isClubVerified: {
    //   type: Boolean,
    //   default: false,
    // },
    stats: {
      type: teamStatsSchema,
      default: () => ({}),
    },
  },
  {
    timestamps: true,
  },
);

// Không cho trùng tên giữa các đội đang ACTIVE (đội DISBANDED giải phóng tên cho đội mới dùng)
// Lưu ý: muốn không phân biệt hoa/thường thì thêm collation: { locale: "vi", strength: 2 }
teamSchema.index(
  { name: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "ACTIVE" },
  },
);

const Team = mongoose.model("Team", teamSchema);
export default Team;
