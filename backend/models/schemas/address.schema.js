import mongoose from "mongoose";

import { GEOJSON_TYPES } from "../../constants/enums.js";

// Có thể chỉ cần tách address value obj và mediaItem VO vì chi 2 cái này dùng chung
// Mấy cái kia embed thẳng vào model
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
        enum: GEOJSON_TYPES,
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
      },
    },
  },
  { _id: false },
);

export default addressSchema;
