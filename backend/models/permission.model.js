// models/Permission.js
import mongoose from "mongoose";

import { ROLE_SCOPES } from "../constants/enums.js";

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
      enum: ROLE_SCOPES,
      required: true,
    },
  },
  { timestamps: true },
);

const Permission = mongoose.model("Permission", permissionSchema);
export default Permission;
