import {
  analyzeBookingPayments,
  BOOKING_STATUS_META,
  BOOKING_TYPE_LABEL,
  formatAddress,
  formatCurrency,
  formatDateTimeRange,
  formatShortCode,
} from "../utils/myBookingsHelpers";

export default function BookingCard({
  booking,
  isCopied,
  isReviewed,
  onCopyId,
  onViewDetail,
  onPayRemaining,
  onReview,
  onCancel,
}) {
  const court = booking.courtId;
  const statusMeta = BOOKING_STATUS_META[booking.status] || {
    label: booking.status,
    cls: "is-neutral",
  };
  const { dateStr, timeStr } = formatDateTimeRange(
    booking.startTime,
    booking.endTime,
  );
  const info = analyzeBookingPayments(booking);
  const thumb = court?.images?.[0]?.url || court?.images?.[0] || "";

  return (
    <article className="mb-card">
      <div className="mb-card__top">
        <div className="mb-card__meta">
          <button
            type="button"
            className="mb-code-btn"
            onClick={() => onCopyId(booking._id)}
            title="Nhấn để copy mã đầy đủ"
          >
            {formatShortCode(booking._id)}
            {isCopied && <span className="mb-copied">Đã copy</span>}
          </button>

          <span className="mb-type-tag">
            {BOOKING_TYPE_LABEL[booking.type] || booking.type}
          </span>

          <span className={`mb-pay-badge ${info.summaryCls}`}>
            {info.summaryLabel}
          </span>
        </div>

        <span className={`mb-status-pill ${statusMeta.cls}`}>
          {statusMeta.label}
        </span>
      </div>

      <div className="mb-card__body">
        <div className="mb-card__thumb">
          {thumb ? (
            <img src={thumb} alt={court?.name || "Sân bóng rổ"} />
          ) : (
            <span className="mb-card__thumb-empty">Không có ảnh</span>
          )}
        </div>

        <div className="mb-card__content">
          <div className="mb-card__info-row">
            <div className="mb-card__info-main">
              <h2 className="mb-card__court-name">
                {court?.name || "Sân đã bị gỡ"}
              </h2>
              <p className="mb-card__address">{formatAddress(court)}</p>
              <p className="mb-card__datetime">
                {dateStr} · <strong>{timeStr}</strong>
              </p>
            </div>

            <div className="mb-card__price-col">
              <span className="mb-card__price-label">Tổng đơn</span>
              <strong className="mb-card__price-val">
                {formatCurrency(booking.totalPrice)}
              </strong>
              {booking.discountAmount > 0 && (
                <span className="mb-card__discount">
                  Đã giảm {formatCurrency(booking.discountAmount)}
                  {booking.promotionCodeSnapshot
                    ? ` (${booking.promotionCodeSnapshot})`
                    : ""}
                </span>
              )}
            </div>
          </div>

          {booking.status === "CANCELLED" && booking.cancelReason && (
            <p className="mb-cancel-reason">
              Lý do hủy: {booking.cancelReason}
            </p>
          )}

          <div className="mb-card__actions">
            <button
              type="button"
              className="mb-link-btn"
              onClick={() => onViewDetail(booking._id)}
            >
              Chi tiết &amp; lịch sử giao dịch
            </button>

            <div className="mb-card__btn-group">
              {info.canPayRemaining && (
                <button
                  type="button"
                  className="mb-btn mb-btn-sm mb-btn-primary"
                  onClick={() =>
                    onPayRemaining(booking, info.remainingAmount, info.method)
                  }
                >
                  Thanh toán nốt 70% ({formatCurrency(info.remainingAmount)})
                </button>
              )}

              {info.canReview &&
                (isReviewed ? (
                  <span className="mb-badge-reviewed">✓ Đã đánh giá</span>
                ) : (
                  <button
                    type="button"
                    className="mb-btn mb-btn-sm mb-btn-amber"
                    onClick={() => onReview(booking)}
                  >
                    Viết đánh giá sân
                  </button>
                ))}

              {info.canCancel && (
                <button
                  type="button"
                  className="mb-btn mb-btn-sm mb-btn-danger-outline"
                  onClick={() => onCancel(booking, info.cancelPolicy)}
                >
                  Hủy đơn
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
