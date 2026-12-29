import {
  ArrowRight,
  Calendar,
  Clock,
  Loader2,
  MapPin,
  ShieldCheck,
  Tag,
  Users,
} from "lucide-react";

import { ENV_LABELS, formatVnd } from "../../../utils/courtShared";
import {
  FALLBACK_COURT_IMAGE,
  formatDateVi,
  formatFullAddress,
  normalizeCourtImages,
} from "../../courts/utils/courtDetailHelpers";
import {
  BOOKING_TYPE_META,
  PAYMENT_METHOD_META,
  PAYMENT_TYPE_META,
} from "../utils/checkoutHelpers";

export default function CheckoutSummaryCard({
  court,
  bookingParams,
  appliedPromo,
  amounts,
  paymentMethod,
  submitting,
  canSubmit,
  disabledReason,
  onSubmit,
}) {
  const thumb = normalizeCourtImages(court?.images)[0] || FALLBACK_COURT_IMAGE;
  const fullAddress = formatFullAddress(court?.address);
  const typeMeta =
    BOOKING_TYPE_META[bookingParams.type] || BOOKING_TYPE_META.CASUAL;

  return (
    <aside className="co-summary-card" aria-label="Tóm tắt đơn đặt sân">
      <div className="co-court-mini">
        <div className="co-court-mini__thumb">
          <img
            src={thumb}
            alt={court?.name || "Sân bóng rổ"}
            onError={(e) => {
              if (e.currentTarget.src !== FALLBACK_COURT_IMAGE) {
                e.currentTarget.src = FALLBACK_COURT_IMAGE;
              }
            }}
          />
          {court?.courtType && (
            <span className="co-court-mini__badge">{court.courtType}</span>
          )}
        </div>

        <div className="co-court-mini__info">
          <div className="co-mini-chips">
            <span className="co-chip-sky">
              {ENV_LABELS[court?.environment] || court?.environment}
            </span>
            <span className="co-chip-navy">{typeMeta.badge}</span>
          </div>
          <h2 className="co-court-mini__name">{court?.name}</h2>
          <p className="co-court-mini__addr">
            <MapPin size={13} />
            <span>{fullAddress}</span>
          </p>
        </div>
      </div>

      <div className="co-divider" />

      <div className="co-meta-list">
        <div className="co-meta-row">
          <span>
            <Calendar size={14} /> Ngày chơi
          </span>
          <strong>{formatDateVi(bookingParams.date)}</strong>
        </div>

        <div className="co-meta-row">
          <span>
            <Clock size={14} /> Khung giờ
          </span>
          <strong>
            {bookingParams.startTime} – {bookingParams.endTime} (
            {bookingParams.durationHours}h)
          </strong>
        </div>

        <div className="co-meta-row">
          <span>
            <Users size={14} /> Số người chơi
          </span>
          <strong>{bookingParams.playerCount} người</strong>
        </div>
      </div>

      <div className="co-divider" />

      <div className="co-price-box">
        <div className="co-price-line">
          <span>
            Giá sân ({formatVnd(court?.pricePerHour)} ×{" "}
            {bookingParams.durationHours}h)
          </span>
          <span>{formatVnd(amounts.subTotal)}</span>
        </div>

        {amounts.discountAmount > 0 && (
          <div className="co-price-line is-discount">
            <span>
              <Tag size={13} /> Giảm giá{" "}
              {appliedPromo?.code ? `(${appliedPromo.code})` : ""}
            </span>
            <span>−{formatVnd(amounts.discountAmount)}</span>
          </div>
        )}

        <div className="co-price-divider" />

        <div className="co-price-line is-total">
          <strong>Tổng giá đơn</strong>
          <strong>{formatVnd(amounts.totalPrice)}</strong>
        </div>

        <div className="co-pay-now-box">
          <div className="co-pay-now-box__row">
            <span>
              {amounts.isFree
                ? "Cần thanh toán"
                : `${PAYMENT_TYPE_META[amounts.effectiveType]} · ${PAYMENT_METHOD_META[paymentMethod]}`}
            </span>
            <strong>
              {amounts.isFree ? "Miễn phí" : formatVnd(amounts.payNow)}
            </strong>
          </div>

          {!amounts.isFree && amounts.payLater > 0 && (
            <div className="co-pay-now-box__sub">
              Còn lại <strong>{formatVnd(amounts.payLater)}</strong> thanh toán
              tại sân
            </div>
          )}
        </div>
      </div>

      {disabledReason && !submitting && (
        <p className="co-disabled-note">{disabledReason}</p>
      )}

      <button
        type="button"
        className="co-btn-primary"
        disabled={!canSubmit || submitting}
        onClick={onSubmit}
      >
        {submitting ? (
          <>
            <Loader2 size={17} className="co-spin" />
            <span>Đang gửi yêu cầu...</span>
          </>
        ) : (
          <>
            <span>Gửi yêu cầu đặt sân</span>
            <ArrowRight size={17} />
          </>
        )}
      </button>

      <p className="co-trust-note">
        <ShieldCheck size={14} />
        <span>
          Đơn ở trạng thái chờ Admin xác nhận · Chưa trừ tiền khi gửi yêu cầu
        </span>
      </p>
    </aside>
  );
}
