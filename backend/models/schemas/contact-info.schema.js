import mongoose from "mongoose";

// Tùy chọn: chỉ lưu khi người đặt nhập liên hệ khác hồ sơ User mặc định
const contactInfoSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    phone: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { _id: false },
);

export default contactInfoSchema;
