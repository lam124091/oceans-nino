import mongoose from "mongoose";

const addressSchema = new mongoose.Schema(
  {
    province: {
      type: String,
      required: true, // Bắt buộc khi user lần đầu thêm hoặc cập nhật address
      trim: true,
    },
    city: {
      type: String,
      required: true, // Bắt buộc khi user lần đầu thêm hoặc cập nhật address
      trim: true,
    },
    ward: {
      type: String,
      required: true, // Bắt buộc khi user lần đầu thêm hoặc cập nhật address
      trim: true,
    },
    street: {
      type: String,
      trim: true,
    },
    location: {
      // GeoJSON Point, optional sau này nếu muốn hiển thị bản đồ hoặc tìm kiếm theo bán kính sân gần nhất
      type: {
        type: String,
        enum: ["Point"],
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
      },
    },
  },
  { _id: false },
);

export default addressSchema;
