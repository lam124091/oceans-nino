import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Home,
  MapPin,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";

import { formatVnd } from "../../../utils/courtShared";
import {
  formatDateVi,
  formatFullAddress,
} from "../../courts/utils/courtDetailHelpers";
import {
  BOOKING_TYPE_META,
  PAYMENT_METHOD_META,
  PAYMENT_TYPE_META,
  shortBookingId,
} from "../utils/checkoutHelpers";

export default function CheckoutSuccessView({
  booking,
  payment,
  court,
  bookingParams,
  onCopyId,
}) {
  const code = shortBookingId(booking?._id);
  const fullAddress = formatFullAddress(court?.address);
  const typeMeta =
    BOOKING_TYPE_META[booking?.type || bookingParams.type] ||
    BOOKING_TYPE_META.CASUAL;

  return (
    <div className="co-success-wrap">
      <div className="co-success-card">
        <div className="co-success-icon">
          <CheckCircle2 size={38} />
        </div>

        <span className="co-status-pending">Chờ duyệt (PENDING_APPROVAL)</span>
        <h1 className="co-success-title">Đã gửi yêu cầu đặt sân!</h1>
        <p className="co-success-sub">
          Hệ thống đã giữ khung giờ cho bạn và gửi yêu cầu tới Admin.{" "}
          {payment?.method === "COD"
            ? "Sau khi được duyệt, bạn thanh toán tiền mặt trực tiếp tại sân."
            : "Sau khi được duyệt, giao dịch thanh toán online sẽ được cập nhật."}
        </p>

        <div className="co-code-strip">
          <div>
            <span className="co-code-strip__label">Mã đơn đặt sân</span>
            <strong className="co-code-strip__val">{code}</strong>
          </div>
          <button
            type="button"
            className="co-btn-outline-sm"
            onClick={() => onCopyId(booking?._id)}
          >
            <Copy size={14} />
            <span>Sao chép ID</span>
          </button>
        </div>

        <div className="co-success-grid">
          <div className="co-success-box">
            <h3>Thông tin sân & lịch chơi</h3>
            <p className="co-success-strong">{court?.name || "Sân bóng rổ"}</p>
            <p className="co-success-line">
              <MapPin size={14} />
              <span>{fullAddress}</span>
            </p>
            <p className="co-success-line">
              <Calendar size={14} />
              <span>{formatDateVi(bookingParams.date)}</span>
            </p>
            <p className="co-success-line">
              <Clock size={14} />
              <span>
                {bookingParams.startTime} – {bookingParams.endTime} (
                {bookingParams.durationHours} giờ)
              </span>
            </p>
            <p className="co-success-line">
              <Users size={14} />
              <span>
                {booking?.playerCount || bookingParams.playerCount} người ·{" "}
                {typeMeta.label}
              </span>
            </p>
          </div>

          <div className="co-success-box">
            <h3>Chi tiết thanh toán</h3>
            <div className="co-success-kv">
              <span>Tổng giá đơn</span>
              <strong>{formatVnd(booking?.totalPrice)}</strong>
            </div>
            {Number(booking?.discountAmount || 0) > 0 && (
              <div className="co-success-kv is-discount">
                <span>
                  Giảm giá{" "}
                  {booking?.promotionCodeSnapshot
                    ? `(${booking.promotionCodeSnapshot})`
                    : ""}
                </span>
                <strong>−{formatVnd(booking.discountAmount)}</strong>
              </div>
            )}
            <div className="co-success-kv">
              <span>Hình thức</span>
              <strong>
                {PAYMENT_TYPE_META[payment?.paymentType] ||
                  payment?.paymentType ||
                  "Trả đủ 100%"}
              </strong>
            </div>
            <div className="co-success-kv">
              <span>Phương thức</span>
              <strong className="co-inline-icon">
                <CreditCard size={14} />
                {PAYMENT_METHOD_META[payment?.method] || payment?.method}
              </strong>
            </div>
            <div className="co-success-kv is-highlight">
              <span>Số tiền đợt này</span>
              <strong>{formatVnd(payment?.amount)}</strong>
            </div>
          </div>
        </div>

        <div className="co-success-actions">
          <Link
            to={`/courts/${bookingParams.courtId}`}
            className="co-btn-ghost"
          >
            <ArrowLeft size={16} />
            <span>Quay lại trang sân</span>
          </Link>
          <Link to="/" className="co-btn-primary co-btn-auto">
            <Home size={16} />
            <span>Về trang chủ</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
