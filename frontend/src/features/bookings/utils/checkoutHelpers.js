import { toMinutes } from "../../../utils/courtShared";

export const BOOKING_TYPE_META = {
  CASUAL: { label: "Chơi tự do", badge: "Chơi lẻ" },
  PRACTICE: { label: "Buổi tập đội", badge: "Buổi tập" },
  MATCH: { label: "Trận đấu giao hữu", badge: "Trận đấu" },
};

export const PAYMENT_METHOD_OPTIONS = [
  {
    value: "VNPAY",
    label: "VNPay",
    desc: "Quét mã QR / thẻ ATM / thẻ quốc tế",
    isOnline: true,
  },
  {
    value: "MOMO",
    label: "Ví MoMo",
    desc: "Thanh toán nhanh qua ứng dụng MoMo",
    isOnline: true,
  },
  {
    value: "COD",
    label: "Thanh toán tại sân (COD)",
    desc: "Trả đủ 100% tiền mặt khi nhận sân",
    isOnline: false,
  },
];

export const PAYMENT_METHOD_META = {
  VNPAY: "VNPay",
  MOMO: "Ví MoMo",
  COD: "Tiền mặt tại sân (COD)",
};

export const PAYMENT_TYPE_META = {
  FULL: "Trả đủ 100%",
  DEPOSIT: "Đặt cọc 30%",
  REMAINING: "Trả nốt 70%",
};

export const shortBookingId = (id) =>
  id ? `#${String(id).slice(-6).toUpperCase()}` : "—";

export const buildIsoFromDateAndTime = (dateKey, hhmm) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateKey || ""))) return null;
  const mins = toMinutes(hhmm);
  if (mins < 0) return null;

  const [year, month, day] = dateKey.split("-").map(Number);
  const hours = Math.floor(mins / 60);
  const minutes = mins % 60;
  const dt = new Date(year, month - 1, day, hours, minutes, 0, 0);
  if (Number.isNaN(dt.getTime())) return null;
  return dt.toISOString();
};

export const parseCheckoutParams = (searchParams) => {
  const courtId = (searchParams.get("courtId") || "").trim();
  const date = (searchParams.get("date") || "").trim();
  const startTime = (searchParams.get("startTime") || "").trim();
  const endTime = (searchParams.get("endTime") || "").trim();
  const rawType = (searchParams.get("type") || "CASUAL").trim().toUpperCase();
  const type = ["CASUAL", "PRACTICE", "MATCH"].includes(rawType)
    ? rawType
    : "CASUAL";

  const rawCount = Number(searchParams.get("playerCount"));
  const playerCount =
    Number.isFinite(rawCount) && rawCount >= 2 ? Math.round(rawCount) : 10;

  const practiceId = (searchParams.get("practiceId") || "").trim() || null;
  const matchRequestId =
    (searchParams.get("matchRequestId") || "").trim() || null;
  const matchId = (searchParams.get("matchId") || "").trim() || null;

  const startIso = buildIsoFromDateAndTime(date, startTime);
  const endIso = buildIsoFromDateAndTime(date, endTime);
  const startMin = toMinutes(startTime);
  const endMin = toMinutes(endTime);

  const hasValidRange = Boolean(
    courtId && startIso && endIso && startMin >= 0 && endMin > startMin,
  );
  const durationHours = hasValidRange ? (endMin - startMin) / 60 : 0;
  const isPastStart = startIso
    ? new Date(startIso).getTime() <= Date.now()
    : false;

  return {
    courtId,
    date,
    startTime,
    endTime,
    startIso,
    endIso,
    durationHours,
    type,
    playerCount,
    practiceId: type === "PRACTICE" ? practiceId : null,
    matchRequestId: type === "MATCH" ? matchRequestId : null,
    matchId: type === "MATCH" ? matchId : null,
    hasValidRange,
    isPastStart,
  };
};

export const normalizePhone = (raw) => String(raw || "").replace(/[\s.-]/g, "");

export const isValidPhoneVi = (raw) =>
  /^(0|\+84)\d{8,10}$/.test(normalizePhone(raw));

export const isValidEmail = (raw) => {
  const str = String(raw || "").trim();
  if (!str) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str);
};

export const resolveDiscountFromPromoResponse = (res, subTotal) => {
  const safeSub = Math.max(0, Math.round(Number(subTotal || 0)));
  const directDiscount =
    res?.discountAmount ??
    res?.data?.discountAmount ??
    res?.preview?.discountAmount;

  const promo = res?.promotion || res?.data?.promotion || null;
  let discountAmount = 0;

  if (directDiscount !== undefined && directDiscount !== null) {
    discountAmount = Number(directDiscount) || 0;
  } else if (promo) {
    if (promo.discountType === "PERCENT") {
      discountAmount = Math.round(
        (safeSub * Number(promo.discountValue || 0)) / 100,
      );
      if (
        promo.maxDiscountAmount !== null &&
        promo.maxDiscountAmount !== undefined
      ) {
        discountAmount = Math.min(
          discountAmount,
          Number(promo.maxDiscountAmount),
        );
      }
    } else {
      discountAmount = Number(promo.discountValue || 0);
    }
  }

  discountAmount = Math.max(0, Math.min(safeSub, Math.round(discountAmount)));
  const code = String(promo?.code || res?.code || res?.promotionCode || "")
    .trim()
    .toUpperCase();

  return {
    code,
    promotion: promo,
    discountAmount,
    totalPrice: Math.max(0, safeSub - discountAmount),
  };
};

export const calculateCheckoutAmounts = ({
  subTotal,
  discountAmount = 0,
  paymentType = "FULL",
}) => {
  const safeSub = Math.max(0, Math.round(Number(subTotal || 0)));
  const safeDiscount = Math.max(
    0,
    Math.min(safeSub, Math.round(Number(discountAmount || 0))),
  );
  const totalPrice = Math.max(0, safeSub - safeDiscount);
  const isFree = totalPrice === 0;
  const effectiveType = isFree ? "FULL" : paymentType;
  const depositAmount = Math.round(totalPrice * 0.3);
  const payNow = effectiveType === "DEPOSIT" ? depositAmount : totalPrice;
  const payLater = Math.max(0, totalPrice - payNow);

  return {
    subTotal: safeSub,
    discountAmount: safeDiscount,
    totalPrice,
    isFree,
    effectiveType,
    depositAmount,
    payNow,
    payLater,
  };
};
