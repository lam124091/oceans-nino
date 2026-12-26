// models/Permission.js
import mongoose from "mongoose";

const permissionSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true, // vd: "team:kick_member", "court:create"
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
  },
  { timestamps: true },
);

const Permission = mongoose.model("Permission", permissionSchema);
export default Permission;
