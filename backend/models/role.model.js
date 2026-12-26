// models/Role.js
import mongoose from "mongoose";

const roleSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true, // "PLAYER", "ADMIN", COURT_OWNER,"ORGANIZER", "TEAM_CAPTAIN", "TEAM_MEMBER"
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    scope: {
      type: String,
      enum: ["SYSTEM", "TEAM"],
      required: true,
    },
    permissions: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Permission",
      },
    ],
  },
  { timestamps: true },
);

const Role = mongoose.model("Role", roleSchema);
export default Role;
