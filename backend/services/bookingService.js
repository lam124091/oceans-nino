import crypto from "crypto";
import mongoose from "mongoose";

import { ACTIVE_BOOKING_STATUSES, BOOKING_TYPES } from "../constants/enums.js";
import Booking from "../models/booking.model.js";
import Court from "../models/court.model.js";
import Payment from "../models/payment.model.js";
import Promotion from "../models/promotion.model.js";
import createServiceError from "../utils/createServiceError.js";
import { notifyByPlayerId } from "./notificationService.js";
import * as playerService from "./playerService.js";

const MAX_PLAYERS_BY_COURT_TYPE = {
  "3x3": 15,
  "5x5": 30,
};

const parseTimeToMinutes = (hhmm) => {
  const [h, m] = String(hhmm).split(":").map(Number);
  return h * 60 + m;
};

const generateTransactionRef = (method) =>
  `TXN-${method}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

// Tính tiền đặt cọc 30% hoặc trả đủ 100%
const calculateInitialPaymentAmount = (totalPrice, paymentType) => {
  if (paymentType === "DEPOSIT") {
    return Math.round(totalPrice * 0.3);
  }
  return totalPrice;
};

// 1. Player tạo đơn đặt sân (FULL 100% hoặc DEPOSIT 30%)
const createBooking = async (accountId, payload = {}) => {
  const {
    courtId,
    startTime,
    endTime,
    type = "CASUAL",
    practiceId = null,
    matchRequestId = null,
    matchId = null,
    playerCount = null,
    contactInfo = null,
    promotionCode = "",
    paymentType = "FULL",
    paymentMethod = "VNPAY",
  } = payload;

  if (!mongoose.Types.ObjectId.isValid(courtId)) {
    throw createServiceError("Invalid court id", 400);
  }

  const normalizedType = String(type).trim().toUpperCase();
  if (!BOOKING_TYPES.includes(normalizedType)) {
    throw createServiceError(`Invalid booking type: ${normalizedType}`, 400);
  }

  // Online xuyên suốt, COD chỉ trả 100% tại sân (không cho cọc COD)
  const normalizedMethod = String(paymentMethod).trim().toUpperCase();
  if (!["VNPAY", "MOMO", "COD"].includes(normalizedMethod)) {
    throw createServiceError("Invalid payment method", 400);
  }

  const normalizedPaymentType = String(paymentType).trim().toUpperCase();
  if (!["FULL", "DEPOSIT"].includes(normalizedPaymentType)) {
    throw createServiceError("Invalid payment type", 400);
  }
  if (normalizedPaymentType === "DEPOSIT" && normalizedMethod === "COD") {
    throw createServiceError(
      "Deposit requires online payment (VNPAY or MOMO)",
      400,
    );
  }

  const playerId = await playerService.getPlayerIdByAccountId(accountId);

  const court = await Court.findById(courtId);
  if (!court || court.status !== "AVAILABLE") {
    throw createServiceError("Court not found or unavailable", 404);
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

  const now = new Date();
  if (start <= now) {
    throw createServiceError("Cannot book a past time slot", 400);
  }

  // Check giờ mở cửa sân và phải cùng ngày
  if (court.operatingHours?.openTime && court.operatingHours?.closeTime) {
    if (start.toDateString() !== end.toDateString()) {
      throw createServiceError(
        "Booking must start and end on the same day",
        400,
      );
    }
    const startMin = start.getHours() * 60 + start.getMinutes();
    const endMin = end.getHours() * 60 + end.getMinutes();
    const openMin = parseTimeToMinutes(court.operatingHours.openTime);
    const closeMin = parseTimeToMinutes(court.operatingHours.closeTime);
    if (startMin < openMin || endMin > closeMin) {
      throw createServiceError(
        `Booking must be within operating hours (${court.operatingHours.openTime} - ${court.operatingHours.closeTime})`,
        400,
      );
    }
  }

  // Check số người chơi theo loại sân (riêng PRACTICE bỏ giới hạn trần vì đã quản lý ở Practice)
  let validPlayerCount = null;
  if (playerCount !== null && playerCount !== undefined && playerCount !== "") {
    const parsedCount = Number(playerCount);
    if (!Number.isInteger(parsedCount) || parsedCount < 1) {
      throw createServiceError("playerCount must be a positive integer", 400);
    }
    if (normalizedType !== "PRACTICE") {
      const maxPlayers = MAX_PLAYERS_BY_COURT_TYPE[court.courtType] || 20;
      if (parsedCount > maxPlayers) {
        throw createServiceError(
          `playerCount for ${court.courtType} court must be between 1 and ${maxPlayers}`,
          400,
        );
      }
    }
    validPlayerCount = parsedCount;
  }

  // Chặn đặt trùng khung giờ với đơn đang chờ duyệt hoặc đã xác nhận
  const conflict = await Booking.findOne({
    courtId,
    status: { $in: ACTIVE_BOOKING_STATUSES },
    startTime: { $lt: end },
    endTime: { $gt: start },
  });
  if (conflict) {
    throw createServiceError(
      "This time slot is already booked or pending approval",
      409,
    );
  }

  const durationHours = (end - start) / 3600000;
  const subTotal = Math.round(durationHours * court.pricePerHour);

  // Kiểm tra mã giảm giá trước (chưa trừ usedCount ở bước này)
  let promotion = null;
  let discountAmount = 0;
  if (promotionCode && promotionCode.trim()) {
    const normalizedCode = promotionCode.trim().toUpperCase();
    promotion = await Promotion.findOne({
      code: normalizedCode,
      isActive: true,
    });
    if (!promotion) {
      throw createServiceError("Promotion code not found or inactive", 404);
    }

    if (now < promotion.startDate || now > promotion.endDate) {
      throw createServiceError(
        "Promotion code is expired or not started yet",
        400,
      );
    }
    if (
      promotion.usageLimit !== null &&
      promotion.usedCount >= promotion.usageLimit
    ) {
      throw createServiceError("Promotion code usage limit reached", 400);
    }
    if (subTotal < promotion.minOrderValue) {
      throw createServiceError(
        "Order value does not meet minimum requirement",
        400,
      );
    }

    const userUsedCount = await Booking.countDocuments({
      bookedBy: playerId,
      promotionId: promotion._id,
      status: { $in: ACTIVE_BOOKING_STATUSES },
    });
    if (userUsedCount >= promotion.usageLimitPerUser) {
      throw createServiceError(
        "You have reached the usage limit for this promotion",
        400,
      );
    }

    if (promotion.discountType === "PERCENT") {
      discountAmount = Math.round((subTotal * promotion.discountValue) / 100);
      if (promotion.maxDiscountAmount !== null) {
        discountAmount = Math.min(discountAmount, promotion.maxDiscountAmount);
      }
    } else {
      discountAmount = Math.min(promotion.discountValue, subTotal);
    }
  }

  const totalPrice = Math.max(0, subTotal - discountAmount);
  const initialAmount = calculateInitialPaymentAmount(
    totalPrice,
    normalizedPaymentType,
  );

  // Tạo Booking -> Payment -> trừ lượt Promotion sau cùng, lỗi thì rollback
  let booking = null;
  let payment = null;
  try {
    booking = await Booking.create({
      courtId,
      bookedBy: playerId,
      type: normalizedType,
      practiceId: normalizedType === "PRACTICE" ? practiceId : null,
      matchRequestId: normalizedType === "MATCH" ? matchRequestId : null,
      matchId: normalizedType === "MATCH" ? matchId : null,
      playerCount: validPlayerCount,
      startTime: start,
      endTime: end,
      pricePerHourSnapshot: court.pricePerHour,
      totalPrice,
      promotionId: promotion ? promotion._id : null,
      promotionCodeSnapshot: promotion ? promotion.code : null,
      discountAmount,
      contactInfo,
      status: "PENDING_APPROVAL",
    });

    payment = await Payment.create({
      bookingId: booking._id,
      paymentType: normalizedPaymentType,
      amount: initialAmount,
      currency: "VND",
      method: normalizedMethod,
      status: "PENDING",
    });

    if (promotion) {
      const updatedPromo = await Promotion.findOneAndUpdate(
        {
          _id: promotion._id,
          isActive: true,
          $or: [
            { usageLimit: null },
            { $expr: { $lt: ["$usedCount", "$usageLimit"] } },
          ],
        },
        { $inc: { usedCount: 1 } },
      );
      if (!updatedPromo) {
        throw createServiceError("Promotion code usage limit reached", 400);
      }
    }
  } catch (error) {
    if (payment) await Payment.findByIdAndDelete(payment._id);
    if (booking) await Booking.findByIdAndDelete(booking._id);
    if (error.name === "ValidationError" || error.name === "CastError") {
      throw createServiceError(error.message, 400);
    }
    throw error;
  }

  return { booking, payment };
};

// 2. Admin duyệt đơn -> CONFIRMED ngay (cả FULL lẫn DEPOSIT)
const approveBooking = async (adminAccountId, bookingId) => {
  if (!mongoose.Types.ObjectId.isValid(bookingId)) {
    throw createServiceError("Invalid booking id", 400);
  }

  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw createServiceError("Booking not found", 404);
  }
  if (booking.status !== "PENDING_APPROVAL") {
    throw createServiceError(
      `Cannot approve booking with status ${booking.status}`,
      400,
    );
  }
  if (booking.startTime <= new Date()) {
    throw createServiceError(
      "Cannot approve a booking after start time has passed",
      400,
    );
  }

  booking.status = "CONFIRMED";
  booking.approvedBy = adminAccountId;
  booking.approvedAt = new Date();
  await booking.save();

  // Trả online (VNPAY / MOMO) -> đánh dấu PAID luôn; COD giữ PENDING chờ Admin xác nhận thu tiền tại sân
  const payment = await Payment.findOne({ bookingId: booking._id }).sort({
    createdAt: -1,
  });
  if (payment && payment.status === "PENDING" && payment.method !== "COD") {
    payment.status = "PAID";
    payment.transactionRef = generateTransactionRef(payment.method);
    payment.paidAt = new Date();
    await payment.save();
  }

  const codeText = booking.bookingCode ? ` #${booking.bookingCode}` : "";
  await notifyByPlayerId({
    recipientPlayerId: booking.bookedBy,
    actorId: null,
    type: "BOOKING_APPROVED",
    title: "Đơn đặt sân đã được duyệt",
    message: `Đơn đặt sân${codeText} của bạn đã được Admin duyệt và xác nhận.`,
    targetType: "BOOKING",
    targetId: booking._id,
    actionUrl: `/bookings/${booking._id}`,
  });

  return { booking, payment };
};

// 3. Hủy đơn theo đúng 3 luật đã chốt
const cancelBooking = async (
  accountId,
  bookingId,
  { reason = "", isAdmin = false } = {},
) => {
  if (!mongoose.Types.ObjectId.isValid(bookingId)) {
    throw createServiceError("Invalid booking id", 400);
  }

  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw createServiceError("Booking not found", 404);
  }

  if (!isAdmin) {
    const playerId = await playerService.getPlayerIdByAccountId(accountId);
    if (String(booking.bookedBy) !== String(playerId)) {
      throw createServiceError("You can only cancel your own booking", 403);
    }
  }

  if (!ACTIVE_BOOKING_STATUSES.includes(booking.status)) {
    throw createServiceError(
      `Cannot cancel booking with status ${booking.status}`,
      400,
    );
  }

  if (
    !isAdmin &&
    booking.status === "CONFIRMED" &&
    new Date() >= booking.startTime
  ) {
    throw createServiceError(
      "Cannot cancel a booking after start time has passed",
      400,
    );
  }

  const wasPending = booking.status === "PENDING_APPROVAL";
  booking.status = "CANCELLED";
  booking.cancelledBy = accountId;
  booking.cancelledAt = new Date();
  booking.cancelReason = String(reason || "")
    .trim()
    .slice(0, 300);
  await booking.save();

  if (booking.promotionId) {
    await Promotion.updateOne(
      { _id: booking.promotionId, usedCount: { $gt: 0 } },
      { $inc: { usedCount: -1 } },
    );
  }

  const payments = await Payment.find({ bookingId: booking._id });

  for (const p of payments) {
    if (wasPending || p.status === "PENDING") {
      p.status = "CANCELLED";
      p.refundAmount = 0;
      await p.save();
      continue;
    }

    if (p.status === "PAID") {
      if (isAdmin) {
        p.status = "REFUNDED";
        p.refundAmount = p.amount;
        p.refundedAt = new Date();
        p.note = "Admin cancelled after confirmation - full refund";
        await p.save();
      } else {
        if (p.paymentType === "DEPOSIT") {
          p.refundAmount = 0;
          p.note =
            "Customer cancelled after confirmation - 30% deposit forfeited";
          await p.save();
        } else if (p.paymentType === "FULL") {
          p.status = "REFUNDED";
          p.refundAmount = Math.round(p.amount * 0.7);
          p.refundedAt = new Date();
          p.note =
            "Customer cancelled after confirmation - 30% fee retained, 70% refunded";
          await p.save();
        } else if (p.paymentType === "REMAINING") {
          p.status = "REFUNDED";
          p.refundAmount = p.amount;
          p.refundedAt = new Date();
          await p.save();
        }
      }
    }
  }

  return { booking, payments };
};

// Gom toàn bộ Payment theo danh sách bookingId (tránh query lặp từng đơn)
const attachPaymentsToBookings = async (bookings) => {
  if (bookings.length === 0) return [];

  const bookingIds = bookings.map((b) => b._id);
  const payments = await Payment.find({ bookingId: { $in: bookingIds } })
    .sort({ createdAt: -1 })
    .lean();

  const paymentMap = new Map();
  for (const p of payments) {
    const key = String(p.bookingId);
    if (!paymentMap.has(key)) paymentMap.set(key, []);
    paymentMap.get(key).push(p);
  }

  return bookings.map((b) => ({
    ...b.toObject({ virtuals: true }),
    payments: paymentMap.get(String(b._id)) || [],
  }));
};

// 4. Lịch sử đặt sân của chính Player đang đăng nhập
const getMyBookings = async (accountId, query = {}) => {
  const playerId = await playerService.getPlayerIdByAccountId(accountId);
  const { status, type, page = 1, limit = 10 } = query;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 10));
  const skip = (pageNum - 1) * limitNum;

  const filter = { bookedBy: playerId };
  if (status) filter.status = String(status).trim().toUpperCase();
  if (type) filter.type = String(type).trim().toUpperCase();

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate(
        "courtId",
        "name region address images courtType environment pricePerHour",
      )
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    Booking.countDocuments(filter),
  ]);

  const items = await attachPaymentsToBookings(bookings);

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

// 5. Chi tiết 1 đơn đặt sân + lịch sử giao dịch (tách riêng isAdmin từ route)
const getBookingById = async (
  accountId,
  bookingId,
  { isAdmin = false } = {},
) => {
  if (!mongoose.Types.ObjectId.isValid(bookingId)) {
    throw createServiceError("Invalid booking id", 400);
  }

  const booking = await Booking.findById(bookingId)
    .populate(
      "courtId",
      "name region address images courtType environment pricePerHour operatingHours status",
    )
    .populate({
      path: "bookedBy",
      select: "userId",
      populate: {
        path: "userId",
        select: "name phone avatar accountId",
        populate: {
          path: "accountId",
          select: "email",
        },
      },
    })
    .populate("approvedBy", "email")
    .populate("cancelledBy", "email");

  if (!booking) {
    throw createServiceError("Booking not found", 404);
  }

  if (!isAdmin) {
    const playerId = await playerService.getPlayerIdByAccountId(accountId);
    if (String(booking.bookedBy?._id) !== String(playerId)) {
      throw createServiceError("You can only view your own booking", 403);
    }
  }

  const payments = await Payment.find({ bookingId: booking._id })
    .sort({ createdAt: -1 })
    .lean();

  return {
    booking: booking.toObject({ virtuals: true }),
    payments,
  };
};

// 6. Admin xem danh sách đơn toàn hệ thống
const getAllBookingsForAdmin = async (query = {}) => {
  const {
    status,
    type,
    courtId,
    bookedBy,
    from,
    to,
    page = 1,
    limit = 12,
  } = query;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const filter = {};
  if (status) filter.status = String(status).trim().toUpperCase();
  if (type) filter.type = String(type).trim().toUpperCase();

  if (courtId) {
    if (!mongoose.Types.ObjectId.isValid(courtId)) {
      throw createServiceError("Invalid court id", 400);
    }
    filter.courtId = courtId;
  }

  if (bookedBy) {
    if (!mongoose.Types.ObjectId.isValid(bookedBy)) {
      throw createServiceError("Invalid bookedBy (player id)", 400);
    }
    filter.bookedBy = bookedBy;
  }

  if (from || to) {
    filter.createdAt = {};
    if (from) {
      const fromDate = new Date(from);
      if (Number.isNaN(fromDate.getTime())) {
        throw createServiceError("Invalid 'from' date", 400);
      }
      filter.createdAt.$gte = fromDate;
    }
    if (to) {
      const toStr = String(to).trim();
      const toDate = /^\d{4}-\d{2}-\d{2}$/.test(toStr)
        ? new Date(`${toStr}T23:59:59.999Z`)
        : new Date(toStr);
      if (Number.isNaN(toDate.getTime())) {
        throw createServiceError("Invalid 'to' date", 400);
      }
      filter.createdAt.$lte = toDate;
    }
  }

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate(
        "courtId",
        "name region address images courtType environment pricePerHour",
      )
      .populate({
        path: "bookedBy",
        select: "userId",
        populate: {
          path: "userId",
          select: "name phone avatar",
        },
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    Booking.countDocuments(filter),
  ]);

  const items = await attachPaymentsToBookings(bookings);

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

// 7. Public: trả khung giờ đã bị giữ chỗ trong 1 ngày (không lộ thông tin người đặt)
const getCourtBookedSlots = async (courtId, query = {}) => {
  if (!mongoose.Types.ObjectId.isValid(courtId)) {
    throw createServiceError("Invalid court id", 400);
  }

  const { date } = query;
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(String(date))) {
    throw createServiceError("Query param 'date' must be YYYY-MM-DD", 400);
  }

  const dayStart = new Date(`${date}T00:00:00.000Z`);
  const dayEnd = new Date(`${date}T23:59:59.999Z`);
  if (Number.isNaN(dayStart.getTime())) {
    throw createServiceError("Invalid date", 400);
  }

  const slots = await Booking.find({
    courtId,
    status: { $in: ACTIVE_BOOKING_STATUSES },
    startTime: { $lt: dayEnd },
    endTime: { $gt: dayStart },
  })
    .select("startTime endTime status -_id")
    .sort({ startTime: 1 });

  return { date, slots };
};

export {
  createBooking,
  approveBooking,
  cancelBooking,
  generateTransactionRef,
  getMyBookings,
  getBookingById,
  getAllBookingsForAdmin,
  getCourtBookedSlots,
};
