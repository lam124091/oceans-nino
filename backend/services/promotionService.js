import mongoose from "mongoose";

import Booking from "../models/booking.model.js";
import Court from "../models/court.model.js";
import Player from "../models/player.model.js";
import Promotion from "../models/promotion.model.js";
import User from "../models/user.model.js";
import createServiceError from "../utils/createServiceError.js";
import * as playerService from "./playerService.js";

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Dùng chung cho cả API validate lẫn bookingService.createBooking
const calculateDiscountAmount = (promotion, subTotal) => {
  let rawDiscount = 0;

  if (promotion.discountType === "PERCENT") {
    rawDiscount = Math.round((subTotal * promotion.discountValue) / 100);
    if (
      promotion.maxDiscountAmount !== null &&
      promotion.maxDiscountAmount !== undefined
    ) {
      rawDiscount = Math.min(rawDiscount, promotion.maxDiscountAmount);
    }
  } else {
    rawDiscount = promotion.discountValue;
  }

  // Không bao giờ giảm vượt quá giá trị đơn
  return Math.max(0, Math.min(rawDiscount, subTotal));
};

// Dùng chung cho POST /api/promotions/validate và lúc tạo đơn Booking (chưa trừ lượt)
const validateAndComputePromotion = async ({
  code,
  courtId,
  subTotal,
  playerId,
  session = null,
}) => {
  const normalizedCode = String(code || "")
    .trim()
    .toUpperCase();
  if (!normalizedCode) {
    throw createServiceError("Promotion code is required", 400);
  }

  const numericSubTotal = Number(subTotal);
  if (!Number.isFinite(numericSubTotal) || numericSubTotal <= 0) {
    throw createServiceError("Order subtotal must be greater than 0", 400);
  }

  const promotion = await Promotion.findOne({ code: normalizedCode }).session(
    session,
  );
  if (!promotion) {
    throw createServiceError("Promotion code not found", 404);
  }

  if (!promotion.isActive) {
    throw createServiceError("Promotion code is inactive", 400);
  }

  const now = new Date();
  if (now < promotion.startDate) {
    throw createServiceError("Promotion code has not started yet", 400);
  }
  if (now > promotion.endDate) {
    throw createServiceError("Promotion code has expired", 400);
  }

  if (promotion.applicableCourtIds.length > 0) {
    if (!courtId || !mongoose.Types.ObjectId.isValid(courtId)) {
      throw createServiceError(
        "A valid courtId is required for this promotion code",
        400,
      );
    }
    const isApplicable = promotion.applicableCourtIds.some(
      (id) => String(id) === String(courtId),
    );
    if (!isApplicable) {
      throw createServiceError(
        "Promotion code is not applicable for this court",
        400,
      );
    }
  }

  if (numericSubTotal < promotion.minOrderValue) {
    throw createServiceError(
      `Minimum order value is ${promotion.minOrderValue}`,
      400,
    );
  }

  if (
    promotion.usageLimit !== null &&
    promotion.usedCount >= promotion.usageLimit
  ) {
    throw createServiceError("Promotion code has reached its usage limit", 400);
  }

  const userUsedCount = await Booking.countDocuments({
    bookedBy: playerId,
    promotionId: promotion._id,
    status: { $nin: ["CANCELLED", "EXPIRED"] },
  }).session(session);

  if (userUsedCount >= promotion.usageLimitPerUser) {
    throw createServiceError(
      "You have reached the usage limit for this promotion code",
      400,
    );
  }

  const discountAmount = calculateDiscountAmount(promotion, numericSubTotal);
  const finalPrice = numericSubTotal - discountAmount;

  return {
    promotion,
    subTotal: numericSubTotal,
    discountAmount,
    finalPrice,
  };
};

const validatePromotion = async (accountId, payload = {}) => {
  const { code, courtId, startTime, endTime, subTotal } = payload;
  // Lấy playerId (từ accountId) để kiểm tra usageLimitPerUser xem player này đã xài cái Promotion này chưa
  const playerId = await playerService.getPlayerIdByAccountId(accountId);

  let computedSubTotal = subTotal;

  // Nếu gửi courtId + startTime + endTime thì tự tính giá gốc từ DB cho chuẩn
  if (courtId && startTime && endTime) {
    if (!mongoose.Types.ObjectId.isValid(courtId)) {
      throw createServiceError("Invalid court id", 400);
    }
    const court = await Court.findById(courtId);
    if (!court || court.status === "INACTIVE") {
      throw createServiceError("Court not found", 404);
    }

    const start = new Date(startTime);
    const end = new Date(endTime);
    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime()) ||
      end <= start
    ) {
      throw createServiceError("Invalid startTime or endTime", 400);
    }

    const hours = (end - start) / 3600000;
    computedSubTotal = Math.round(hours * court.pricePerHour);
  }

  const result = await validateAndComputePromotion({
    code,
    courtId,
    subTotal: computedSubTotal,
    playerId, // playerId: playerId,
  });

  return {
    promotion: {
      _id: result.promotion._id,
      code: result.promotion.code,
      description: result.promotion.description,
      discountType: result.promotion.discountType,
      discountValue: result.promotion.discountValue,
      maxDiscountAmount: result.promotion.maxDiscountAmount,
      minOrderValue: result.promotion.minOrderValue,
      endDate: result.promotion.endDate,
    },
    subTotal: result.subTotal,
    discountAmount: result.discountAmount,
    finalPrice: result.finalPrice,
  };
};

const getAvailablePromotions = async (query = {}) => {
  const { courtId } = query;
  const now = new Date();

  const conditions = [
    {
      isActive: true,
      startDate: { $lte: now },
      endDate: { $gte: now },
    },
    {
      $or: [
        { usageLimit: null },
        { $expr: { $lt: ["$usedCount", "$usageLimit"] } },
      ],
    },
  ];

  if (courtId) {
    if (!mongoose.Types.ObjectId.isValid(courtId)) {
      throw createServiceError("Invalid court id", 400);
    }
    conditions.push({
      $or: [
        { applicableCourtIds: { $size: 0 } },
        { applicableCourtIds: new mongoose.Types.ObjectId(courtId) },
      ],
    });
  }

  const items = await Promotion.find({ $and: conditions }).sort({ endDate: 1 });
  return { items };
};

const getPromotions = async (query = {}) => {
  const { isActive, discountType, search, page = 1, limit = 12 } = query;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const filter = {};
  if (isActive !== undefined) {
    filter.isActive = isActive === true || isActive === "true";
  }
  if (discountType) {
    filter.discountType = discountType.trim().toUpperCase();
  }
  if (search) {
    filter.code = new RegExp(escapeRegex(search.trim()), "i");
  }

  const [items, total] = await Promise.all([
    Promotion.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
    Promotion.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  };
};

const getPromotionById = async (promotionId) => {
  if (!mongoose.Types.ObjectId.isValid(promotionId)) {
    throw createServiceError("Invalid promotion id", 400);
  }

  const promotion = await Promotion.findById(promotionId);
  if (!promotion) {
    throw createServiceError("Promotion not found", 404);
  }

  return promotion;
};

const createPromotion = async (accountId, payload = {}) => {
  const {
    code,
    description,
    discountType,
    discountValue,
    maxDiscountAmount,
    minOrderValue,
    startDate,
    endDate,
    usageLimit,
    usageLimitPerUser,
    applicableCourtIds,
    isActive,
  } = payload;

  if (
    !code ||
    !discountType ||
    discountValue === undefined ||
    !startDate ||
    !endDate
  ) {
    throw createServiceError("Missing required promotion fields", 400);
  }

  try {
    const promotion = await Promotion.create({
      code,
      description,
      discountType: String(discountType).trim().toUpperCase(),
      discountValue,
      maxDiscountAmount:
        String(discountType).trim().toUpperCase() === "FIXED"
          ? null
          : (maxDiscountAmount ?? null),
      minOrderValue,
      startDate,
      endDate,
      usageLimit: usageLimit ?? null,
      usageLimitPerUser,
      applicableCourtIds,
      isActive,
      createdBy: accountId,
    });
    return promotion;
  } catch (error) {
    if (error.code === 11000) {
      throw createServiceError("Promotion code already exists", 409);
    }
    if (error.name === "ValidationError" || error.name === "CastError") {
      throw createServiceError(error.message, 400);
    }
    throw error;
  }
};

const updatePromotion = async (promotionId, payload = {}) => {
  if (!mongoose.Types.ObjectId.isValid(promotionId)) {
    throw createServiceError("Invalid promotion id", 400);
  }

  const promotion = await Promotion.findById(promotionId);
  if (!promotion) {
    throw createServiceError("Promotion not found", 404);
  }

  if (
    payload.usageLimit !== undefined &&
    payload.usageLimit !== null &&
    Number(payload.usageLimit) < promotion.usedCount
  ) {
    throw createServiceError(
      `usageLimit cannot be less than usedCount (${promotion.usedCount})`,
      400,
    );
  }

  const allowedFields = [
    "code",
    "description",
    "discountType",
    "discountValue",
    "maxDiscountAmount",
    "minOrderValue",
    "startDate",
    "endDate",
    "usageLimit",
    "usageLimitPerUser",
    "applicableCourtIds",
    "isActive",
  ];

  for (const field of allowedFields) {
    if (payload[field] !== undefined) {
      promotion[field] = payload[field];
    }
  }

  try {
    await promotion.save();
    return promotion;
  } catch (error) {
    if (error.code === 11000) {
      throw createServiceError("Promotion code already exists", 409);
    }
    if (error.name === "ValidationError" || error.name === "CastError") {
      throw createServiceError(error.message, 400);
    }
    throw error;
  }
};

const deactivatePromotion = async (promotionId) => {
  if (!mongoose.Types.ObjectId.isValid(promotionId)) {
    throw createServiceError("Invalid promotion id", 400);
  }

  const promotion = await Promotion.findById(promotionId);
  if (!promotion) {
    throw createServiceError("Promotion not found", 404);
  }

  // Soft delete (tắt mã) để giữ nguyên lịch sử promotionId trên Booking cũ
  promotion.isActive = false;
  await promotion.save();

  return promotion;
};

export {
  calculateDiscountAmount,
  validateAndComputePromotion,
  validatePromotion,
  getAvailablePromotions,
  getPromotions,
  getPromotionById,
  createPromotion,
  updatePromotion,
  deactivatePromotion,
};
