import mongoose from "mongoose";

import { MEDIA_TYPES } from "../../constants/enums.js";

// Subdocument lưu ảnh/video đính kèm (đồng bộ kiểu dữ liệu với Court, không tạo _id thừa)
const mediaItemSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: true,
      trim: true,
    },
    publicId: {
      type: String,
      trim: true,
      default: "",
    },
    type: {
      type: String,
      enum: MEDIA_TYPES,
      default: "IMAGE",
      required: true,
    },
  },
  { _id: false },
);

export default mediaItemSchema;
