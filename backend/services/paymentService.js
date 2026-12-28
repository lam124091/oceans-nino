import mongoose from "mongoose";

import Booking from "../models/booking.model.js";
import Payment from "../models/payment.model.js";
import createServiceError from "../utils/createServiceError.js";
import { generateTransactionRef } from "./bookingService.js";
import * as playerService from "./playerService.js";

// Khách hàng tự bấm "Thanh toán nốt 70%" cho đơn DEPOSIT
const payRemainingBalance = async (
  accountId,
  bookingId,
  { method = "VNPAY" } = {},
) => {
  if (!mongoose.Types.ObjectId.isValid(bookingId)) {
    throw createServiceError("Invalid booking id", 400);
  }

  // Luật #3: Cọc 30% online thì 70% còn lại bắt buộc trả online
  const normalizedMethod = String(method).trim().toUpperCase();
  if (!["VNPAY", "MOMO"].includes(normalizedMethod)) {
    throw createServiceError(
      "Remaining balance must be paid online (VNPAY or MOMO)",
      400,
    );
  }

  const playerId = await playerService.getPlayerIdByAccountId(accountId);
  const booking = await Booking.findById(bookingId);

  if (!booking) {
    throw createServiceError("Booking not found", 404);
  }
  if (String(booking.bookedBy) !== String(playerId)) {
    throw createServiceError("You can only pay for your own booking", 403);
  }
  if (booking.status !== "CONFIRMED") {
    throw createServiceError(
      "Only confirmed bookings can pay the remaining balance",
      400,
    );
  }

  // Đến ngày giờ đá mà chưa thanh toán nốt -> giữ 30% cọc, không cho trả bù
  if (new Date() >= booking.startTime) {
    throw createServiceError(
      "Overdue: match/booking start time has passed. Your 30% deposit is forfeited.",
      400,
    );
  }

  const depositPayment = await Payment.findOne({
    bookingId: booking._id,
    paymentType: "DEPOSIT",
    status: "PAID",
  });
  if (!depositPayment) {
    throw createServiceError("No paid deposit found for this booking", 400);
  }

  const existingRemaining = await Payment.findOne({
    bookingId: booking._id,
    paymentType: "REMAINING",
    status: "PAID",
  });
  if (existingRemaining) {
    throw createServiceError("Remaining balance has already been paid", 409);
  }

  const remainingAmount = Math.max(
    0,
    booking.totalPrice - depositPayment.amount,
  );

  let payment;
  try {
    payment = await Payment.create({
      bookingId: booking._id,
      paymentType: "REMAINING",
      amount: remainingAmount,
      currency: "VND",
      method: normalizedMethod,
      status: "PAID",
      transactionRef: generateTransactionRef(normalizedMethod),
      paidAt: new Date(),
    });
  } catch (error) {
    if (error.code === 11000) {
      throw createServiceError("Remaining balance has already been paid", 409);
    }
    throw error;
  }

  return {
    message: `Đã thanh toán thành công ${remainingAmount.toLocaleString("vi-VN")}₫ (70% còn lại) — Mã GD: ${payment.transactionRef}`,
    payment,
  };
};

// Admin xác nhận đã thu tiền mặt COD tại sân
const markCodPaymentPaid = async (paymentId) => {
  if (!mongoose.Types.ObjectId.isValid(paymentId)) {
    throw createServiceError("Invalid payment id", 400);
  }

  const payment = await Payment.findById(paymentId);
  if (!payment) {
    throw createServiceError("Payment not found", 404);
  }
  if (payment.method !== "COD") {
    throw createServiceError(
      "Only COD payments can be marked as paid manually",
      400,
    );
  }
  if (payment.status !== "PENDING") {
    throw createServiceError(`Payment is already ${payment.status}`, 400);
  }

  const booking = await Booking.findById(payment.bookingId).select("status");
  if (!booking || booking.status !== "CONFIRMED") {
    throw createServiceError(
      "Can only confirm COD payment for a confirmed booking",
      400,
    );
  }

  payment.status = "PAID";
  payment.transactionRef = generateTransactionRef(payment.method);
  payment.paidAt = new Date();
  await payment.save();

  return payment;
};

// Thống kê doanh thu (dùng index { status: 1, paidAt: -1 })
const getRevenueSummary = async ({ from, to } = {}) => {
  const match = { status: { $in: ["PAID", "REFUNDED"] } };
  if (from || to) {
    match.paidAt = {};
    if (from) {
      const fromDate = new Date(from);
      if (Number.isNaN(fromDate.getTime())) {
        throw createServiceError("Invalid 'from' date", 400);
      }
      match.paidAt.$gte = fromDate;
    }
    if (to) {
      const toStr = String(to).trim();
      // Nếu truyền dạng YYYY-MM-DD (10 ký tự) thì tính tới cuối ngày 23:59:59.999Z
      const toDate = /^\d{4}-\d{2}-\d{2}$/.test(toStr)
        ? new Date(`${toStr}T23:59:59.999Z`)
        : new Date(toStr);
      if (Number.isNaN(toDate.getTime())) {
        throw createServiceError("Invalid 'to' date", 400);
      }
      match.paidAt.$lte = toDate;
    }
  }

  const [summary] = await Payment.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        totalCollected: { $sum: "$amount" },
        totalRefunded: { $sum: "$refundAmount" },
        netRevenue: { $sum: { $subtract: ["$amount", "$refundAmount"] } },
        transactionCount: { $sum: 1 },
      },
    },
    {
      $project: {
        _id: 0,
        totalCollected: 1,
        totalRefunded: 1,
        netRevenue: 1,
        transactionCount: 1,
      },
    },
  ]);

  return (
    summary || {
      totalCollected: 0,
      totalRefunded: 0,
      netRevenue: 0,
      transactionCount: 0,
    }
  );
};

export { payRemainingBalance, markCodPaymentPaid, getRevenueSummary };
