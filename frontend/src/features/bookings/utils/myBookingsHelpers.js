export const STATUS_TABS = [
  { key: "", label: "Tất cả" },
  { key: "PENDING_APPROVAL", label: "Chờ duyệt" },
  { key: "CONFIRMED", label: "Đã xác nhận" },
  { key: "CANCELLED", label: "Đã hủy" },
];

export const BOOKING_STATUS_META = {
  PENDING_APPROVAL: { label: "Chờ duyệt", cls: "is-pending" },
  CONFIRMED: { label: "Đã xác nhận", cls: "is-confirmed" },
  CANCELLED: { label: "Đã hủy", cls: "is-cancelled" },
};

export const BOOKING_TYPE_LABEL = {
  CASUAL: "Chơi lẻ",
  PRACTICE: "Buổi tập",
  MATCH: "Thi đấu",
};

export const PAYMENT_TYPE_LABEL = {
  FULL: "Trả đủ 100%",
  DEPOSIT: "Đặt cọc 30%",
  REMAINING: "Thanh toán 70%",
};

export const PAYMENT_STATUS_META = {
  PENDING: { label: "Chờ thanh toán", cls: "is-pending" },
  PAID: { label: "Đã thanh toán", cls: "is-paid" },
  FAILED: { label: "Thất bại", cls: "is-failed" },
  REFUNDED: { label: "Đã hoàn tiền", cls: "is-refunded" },
  CANCELLED: { label: "Đã hủy GD", cls: "is-cancelled" },
};

export const ONLINE_METHODS = ["VNPAY", "MOMO"];

export const formatCurrency = (amount = 0) =>
  `${Math.max(0, Number(amount) || 0).toLocaleString("vi-VN")}₫`;

export const formatShortCode = (id = "") =>
  id ? `#${String(id).slice(-8).toUpperCase()}` : "";

export const formatDateTimeRange = (startIso, endIso) => {
  const start = new Date(startIso);
  const end = new Date(endIso);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return { dateStr: "—", timeStr: "—" };
  }
  const dateStr = start.toLocaleDateString("vi-VN", {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  const startTime = start.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const endTime = end.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return { dateStr, timeStr: `${startTime} – ${endTime}` };
};

export const formatAddress = (court) => {
  if (!court) return "Chưa rõ địa chỉ";
  const a = court.address;
  if (typeof a === "string") return a;
  if (a && typeof a === "object") {
    return [a.street, a.ward, a.city, a.province].filter(Boolean).join(", ");
  }
  return court.region || "";
};

export const analyzeBookingPayments = (booking) => {
  const payments = Array.isArray(booking.payments) ? booking.payments : [];
  const now = Date.now();
  const startMs = new Date(booking.startTime).getTime();
  const endMs = new Date(booking.endTime).getTime();

  const depositPaid = payments.find(
    (p) => p.paymentType === "DEPOSIT" && p.status === "PAID",
  );
  const remainingPaid = payments.find(
    (p) => p.paymentType === "REMAINING" && p.status === "PAID",
  );
  const fullPaid = payments.find(
    (p) => p.paymentType === "FULL" && p.status === "PAID",
  );
  const pendingInitial = payments.find(
    (p) =>
      ["FULL", "DEPOSIT"].includes(p.paymentType) && p.status === "PENDING",
  );
  const refundedPayments = payments.filter((p) => p.status === "REFUNDED");
  const totalRefunded = refundedPayments.reduce(
    (sum, p) => sum + (Number(p.refundAmount) || 0),
    0,
  );

  const method =
    depositPaid?.method ||
    fullPaid?.method ||
    pendingInitial?.method ||
    payments[0]?.method ||
    "";

  const remainingAmount = depositPaid
    ? Math.max(
        0,
        (Number(booking.totalPrice) || 0) - (Number(depositPaid.amount) || 0),
      )
    : 0;

  const isBeforeStart = now < startMs;
  const isAfterEnd = now >= endMs;
  const isOnlineDeposit = Boolean(
    depositPaid && ONLINE_METHODS.includes(depositPaid.method),
  );

  const canPayRemaining =
    booking.status === "CONFIRMED" &&
    isOnlineDeposit &&
    !remainingPaid &&
    !fullPaid &&
    remainingAmount > 0 &&
    isBeforeStart;

  const isDepositOverdue =
    booking.status === "CONFIRMED" &&
    isOnlineDeposit &&
    !remainingPaid &&
    !fullPaid &&
    remainingAmount > 0 &&
    !isBeforeStart;

  const canCancel =
    booking.status === "PENDING_APPROVAL" ||
    (booking.status === "CONFIRMED" && isBeforeStart);

  const canReview = booking.status === "CONFIRMED" && isAfterEnd;

  let summaryLabel = "Chưa có giao dịch";
  let summaryCls = "is-neutral";

  if (booking.status === "CANCELLED") {
    if (totalRefunded > 0) {
      summaryLabel = `Đã hoàn ${formatCurrency(totalRefunded)}`;
      summaryCls = "is-info";
    } else if (depositPaid) {
      summaryLabel = `Đã mất cọc 30% (${formatCurrency(depositPaid.amount)})`;
      summaryCls = "is-danger";
    } else {
      summaryLabel = "Đã hủy — không mất phí";
    }
  } else if (fullPaid || (depositPaid && remainingPaid)) {
    summaryLabel = `Đã thanh toán đủ (${method || "ONLINE"})`;
    summaryCls = "is-paid";
  } else if (depositPaid && !remainingPaid) {
    summaryLabel = isDepositOverdue
      ? `Quá giờ — mất cọc ${formatCurrency(depositPaid.amount)}`
      : `Đã cọc 30% (${formatCurrency(depositPaid.amount)}) • Còn ${formatCurrency(remainingAmount)}`;
    summaryCls = isDepositOverdue ? "is-danger" : "is-pending";
  } else if (method === "COD" && booking.status === "CONFIRMED") {
    summaryLabel = "COD — Thanh toán tại sân";
    summaryCls = "is-cod";
  } else if (pendingInitial) {
    summaryLabel = `${PAYMENT_TYPE_LABEL[pendingInitial.paymentType] || pendingInitial.paymentType} (${pendingInitial.method}) • Chờ duyệt`;
    summaryCls = "is-pending";
  } else if (refundedPayments.length > 0) {
    summaryLabel = `Đã hoàn ${formatCurrency(totalRefunded)}`;
    summaryCls = "is-info";
  }

  let cancelPolicy = {
    title: "Hủy đơn miễn phí",
    description:
      "Đơn đang chờ duyệt nên bạn có thể hủy thoải mái, không mất phí.",
    tone: "safe",
  };

  if (booking.status === "CONFIRMED") {
    if (fullPaid) {
      const fee = Math.round(fullPaid.amount * 0.3);
      const refund = Math.round(fullPaid.amount * 0.7);
      cancelPolicy = {
        title: "Cảnh báo giữ 30% phí đặt sân",
        description: `Đơn đã xác nhận và trả đủ 100%. Nếu hủy, hệ thống giữ lại 30% (${formatCurrency(fee)}) và hoàn lại 70% (${formatCurrency(refund)}).`,
        tone: "danger",
      };
    } else if (depositPaid && remainingPaid) {
      cancelPolicy = {
        title: "Cảnh báo mất cọc 30%",
        description: `Đơn đã xác nhận. Nếu hủy, bạn sẽ mất tiền cọc 30% (${formatCurrency(depositPaid.amount)}) và được hoàn lại phần 70% đã trả (${formatCurrency(remainingPaid.amount)}).`,
        tone: "danger",
      };
    } else if (depositPaid) {
      cancelPolicy = {
        title: "Cảnh báo mất cọc 30%",
        description: `Đơn đã xác nhận. Nếu hủy lúc này, bạn sẽ mất toàn bộ tiền cọc 30% (${formatCurrency(depositPaid.amount)}), không hoàn tiền.`,
        tone: "danger",
      };
    } else if (method === "COD") {
      cancelPolicy = {
        title: "Xác nhận hủy đơn COD",
        description:
          "Đơn đã xác nhận nhưng bạn chưa thanh toán tiền mặt tại sân nên không phát sinh mất phí.",
        tone: "warn",
      };
    }
  }

  return {
    method,
    remainingAmount,
    canPayRemaining,
    canCancel,
    canReview,
    summaryLabel,
    summaryCls,
    cancelPolicy,
  };
};
