import mongoose from "mongoose";

import Court from "../models/court.model.js";
import Wishlist from "../models/wishlist.model.js";
import createServiceError from "../utils/createServiceError.js";
import * as playerService from "./playerService.js";

// Lấy danh sách sân đã lưu của chính mình
const getMyWishlist = async (accountId) => {
  const playerId = await playerService.getPlayerIdByAccountId(accountId);

  const docs = await Wishlist.find({
    playerId,
    itemType: "COURT",
  })
    .populate({
      path: "itemId",
      model: "Court",
      select:
        "name region address images courtType environment pricePerHour ratingStats status",
    })
    .sort({ createdAt: -1 })
    .lean();

  // Bỏ qua sân đã bị xóa mềm (INACTIVE) hoặc không còn tồn tại
  const items = docs.filter(
    (doc) => doc.itemId && doc.itemId.status !== "INACTIVE",
  );

  return { items };
};

// Lưu sân vào danh sách yêu thích
const addCourtToWishlist = async (accountId, courtId) => {
  if (!mongoose.Types.ObjectId.isValid(courtId)) {
    throw createServiceError("Invalid court id", 400);
  }

  const playerId = await playerService.getPlayerIdByAccountId(accountId);
  const court = await Court.findById(courtId).select("_id status");

  if (!court || court.status === "INACTIVE") {
    throw createServiceError("Court not found", 404);
  }

  try {
    const wishlist = await Wishlist.create({
      playerId,
      itemType: "COURT",
      itemId: courtId,
    });
    return { wishlist };
  } catch (error) {
    if (error.code === 11000) {
      throw createServiceError("Court is already in your wishlist", 409);
    }
    throw error;
  }
};

// Bỏ lưu sân khỏi danh sách yêu thích
const removeCourtFromWishlist = async (accountId, courtId) => {
  if (!mongoose.Types.ObjectId.isValid(courtId)) {
    throw createServiceError("Invalid court id", 400);
  }

  const playerId = await playerService.getPlayerIdByAccountId(accountId);
  const deleted = await Wishlist.findOneAndDelete({
    playerId,
    itemType: "COURT",
    itemId: courtId,
  });

  if (!deleted) {
    throw createServiceError("Court is not in your wishlist", 404);
  }

  return { wishlist: deleted };
};

export { getMyWishlist, addCourtToWishlist, removeCourtFromWishlist };
