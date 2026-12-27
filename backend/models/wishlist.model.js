import mongoose from "mongoose";

import { WISHLIST_ITEM_TYPES } from "../constants/enums.js";

// Danh sách yêu thích / đã lưu (tách 1 doc / 1 mục, không nhét mảng vào Player)
// - Mặc định dùng cho Sân yêu thích ("COURT") trên icon tim / Wishlist ở Header
// - Mở rộng sẵn "TEAM" (đội theo dõi) và "POST" (bài viết đã lưu) trên cùng 1 collection
const wishlistSchema = new mongoose.Schema(
  {
    // Đồng bộ với PostLike & Booking (chỉ người chơi đi lưu sân, theo dõi đội, lưu bài)
    playerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Player",
      required: true,
    },

    itemType: {
      type: String,
      enum: WISHLIST_ITEM_TYPES,
      default: "COURT",
      required: true,
    },

    // Populate động ở Service theo tab itemType (tránh tạo 3 cột ref courtId / teamId / postId thừa)
    // Ví dụ tab Sân đã lưu:
    //   Wishlist.find({ playerId, itemType: "COURT" })
    //     .sort({ createdAt: -1 })
    //     .populate({
    //       path: "itemId",
    //       model: "Court",
    //       select: "name street address pricePerHour images ratingStats status",
    //     });
    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
  },
  {
    // Wishlist chỉ thêm (save) hoặc xóa (unsave), không cần updatedAt
    timestamps: { createdAt: true, updatedAt: false },
  },
);

// --- Indexes ---
// 1. Chặn 1 người chơi lưu trùng cùng 1 sân / đội / bài viết
wishlistSchema.index({ playerId: 1, itemType: 1, itemId: 1 }, { unique: true });

// 2. Lấy danh sách đã lưu theo từng tab (mới lưu lên đầu)
wishlistSchema.index({ playerId: 1, itemType: 1, createdAt: -1 });

// 3. Đếm nhanh tổng lượt lưu của 1 sân / đội / bài viết
wishlistSchema.index({ itemType: 1, itemId: 1 });

const Wishlist = mongoose.model("Wishlist", wishlistSchema);
export default Wishlist;
