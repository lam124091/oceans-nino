import mongoose from "mongoose";

import Booking from "../models/booking.model.js";
import CourtReview from "../models/court-review.model.js";
import Court from "../models/court.model.js";
import createServiceError from "../utils/createServiceError.js";
import * as playerService from "./playerService.js";

const isValidId = (id) => Boolean(id && mongoose.Types.ObjectId.isValid(id));
const round1 = (val) => Math.round(val * 10) / 10;

// Gọi lại sau khi tạo mới (hoặc sau này khi Admin ẩn/xóa review)
const recalculateCourtRatingStats = async (courtId) => {
  const [stats] = await CourtReview.aggregate([
    {
      $match: {
        courtId: new mongoose.Types.ObjectId(String(courtId)),
        status: "ACTIVE",
      },
    },
    {
      $group: {
        _id: "$courtId",
        avgOverall: { $avg: "$overall" },
        avgFacility: { $avg: "$facility" },
        avgCleanliness: { $avg: "$cleanliness" },
        avgService: { $avg: "$service" },
        totalReviews: { $sum: 1 },
      },
    },
  ]);

  const ratingStats = stats
    ? {
        avgOverall: round1(stats.avgOverall),
        avgFacility: round1(stats.avgFacility),
        avgCleanliness: round1(stats.avgCleanliness),
        avgService: round1(stats.avgService),
        totalReviews: stats.totalReviews,
      }
    : {
        avgOverall: 0,
        avgFacility: 0,
        avgCleanliness: 0,
        avgService: 0,
        totalReviews: 0,
      };

  await Court.findByIdAndUpdate(courtId, { ratingStats });
  return ratingStats;
};

// 1. Tạo đánh giá sân từ 1 Booking CONFIRMED đã kết thúc giờ chơi
const createCourtReview = async (accountId, payload = {}) => {
  const {
    bookingId,
    facility,
    cleanliness,
    service,
    comment = "",
    media = [],
  } = payload;

  if (!isValidId(bookingId)) {
    throw createServiceError("Invalid booking id", 400);
  }

  const scores = {
    facility: Number(facility),
    cleanliness: Number(cleanliness),
    service: Number(service),
  };
  for (const [key, value] of Object.entries(scores)) {
    if (!Number.isFinite(value) || value < 1 || value > 5) {
      throw createServiceError(`${key} must be a number between 1 and 5`, 400);
    }
  }

  if (!Array.isArray(media)) {
    throw createServiceError("media must be an array", 400);
  }
  if (media.length > 5) {
    throw createServiceError("Maximum 5 images/videos per review", 400);
  }

  const playerId = await playerService.getPlayerIdByAccountId(accountId);
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw createServiceError("Booking not found", 404);
  }

  if (String(booking.bookedBy) !== String(playerId)) {
    throw createServiceError("You can only review your own booking", 403);
  }

  if (booking.status !== "CONFIRMED") {
    throw createServiceError("Only confirmed bookings can be reviewed", 400);
  }
  if (booking.endTime > new Date()) {
    throw createServiceError(
      "You can review only after the booking has ended",
      400,
    );
  }

  try {
    // Luôn lấy courtId từ booking (không tin courtId client gửi lên)
    const review = await CourtReview.create({
      courtId: booking.courtId,
      playerId,
      bookingId: booking._id,
      facility: scores.facility,
      cleanliness: scores.cleanliness,
      service: scores.service,
      comment: String(comment ?? "").trim(),
      media,
    });

    const ratingStats = await recalculateCourtRatingStats(booking.courtId);
    await review.populate({
      path: "playerId",
      select: "userId",
      populate: { path: "userId", select: "name avatar" },
    });

    return { review, ratingStats };
  } catch (error) {
    if (error.code === 11000) {
      throw createServiceError("This booking has already been reviewed", 409);
    }
    if (error.name === "ValidationError") {
      throw createServiceError(error.message, 400);
    }
    throw error;
  }
};

// 2. PUBLIC: Danh sách đánh giá của 1 sân (kèm ratingStats & phân trang)
const getCourtReviews = async (courtId, query = {}) => {
  if (!isValidId(courtId)) {
    throw createServiceError("Invalid court id", 400);
  }

  const court = await Court.findById(courtId)
    .select("ratingStats status")
    .lean();
  if (!court || court.status === "INACTIVE") {
    throw createServiceError("Court not found", 404);
  }

  const pageNum = Math.max(1, Number(query.page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(query.limit) || 10));
  const skip = (pageNum - 1) * limitNum;

  const filter = { courtId, status: "ACTIVE" };
  const [items, total] = await Promise.all([
    CourtReview.find(filter)
      .populate({
        path: "playerId",
        select: "userId",
        populate: { path: "userId", select: "name avatar" },
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    CourtReview.countDocuments(filter),
  ]);

  return {
    ratingStats: court.ratingStats,
    items,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  };
};

export { recalculateCourtRatingStats, createCourtReview, getCourtReviews };
