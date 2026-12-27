import mongoose from "mongoose";

// Schema lưu trữ thống kê đánh giá của sân bóng.
// Các giá trị được tính toán trước từ collection CourtReview
// nhằm tối ưu tốc độ truy vấn và hiển thị thông tin sân bóng.
const courtRatingStatsSchema = new mongoose.Schema(
  {
    // Điểm đánh giá trung bình tổng thể của sân bóng.
    avgOverall: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },

    // Điểm đánh giá trung bình về cơ sở vật chất của sân.
    avgFacility: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },

    // Điểm đánh giá trung bình về mức độ sạch sẽ và vệ sinh của sân.
    avgCleanliness: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },

    // Điểm đánh giá trung bình về thái độ và chất lượng phục vụ.
    avgService: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },

    // Tổng số lượt đánh giá mà sân bóng đã nhận được.
    totalReviews: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    _id: false,
  },
);

export default courtRatingStatsSchema;
