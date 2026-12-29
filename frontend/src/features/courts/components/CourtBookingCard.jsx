import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Clock,
  Minus,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
} from "lucide-react";

import { formatVnd } from "../../../utils/courtShared";
import {
  BOOKING_TYPE_OPTIONS,
  calculateBookingSummary,
  getAvailableEndTimes,
  getDateKeyWithOffset,
  getTodayDateKey,
  MAX_PLAYERS_BY_COURT_TYPE,
  MIN_PLAYERS,
} from "../utils/courtDetailHelpers";

import "../styles/court-booking-card.css";

export default function CourtBookingCard({
  court,
  slots = [],
  selectedDate,
  onDateChange,
  startTime,
  endTime,
  onStartTimeChange,
  onEndTimeChange,
  bookingType,
  onBookingTypeChange,
  contextInfo = {},
  playerCount,
  onPlayerCountChange,
  onContinue,
}) {
  const todayKey = getTodayDateKey();
  const tomorrowKey = getDateKeyWithOffset(1);
  const freeSlots = slots.filter((slot) => !slot.isDisabled);
  const endTimeOptions = getAvailableEndTimes(slots, startTime);

  const summary = calculateBookingSummary({
    startTime,
    endTime,
    pricePerHour: court?.pricePerHour,
  });

  const maxPlayers = MAX_PLAYERS_BY_COURT_TYPE[court?.courtType] || 16;
  const avgOverall = Number(court?.ratingStats?.avgOverall || 0);
  const totalReviews = Number(court?.ratingStats?.totalReviews || 0);

  const isAvailable = court?.status === "AVAILABLE";
  const canProceed = isAvailable && freeSlots.length > 0 && summary.isValid;

  const ctaLabel = !isAvailable
    ? court?.status === "MAINTENANCE"
      ? "Sân đang bảo trì"
      : "Sân đã ngưng hoạt động"
    : freeSlots.length === 0
      ? "Hết giờ trống trong ngày"
      : "Tiếp tục thanh toán";

  const hasContext = Boolean(
    contextInfo.practiceId || contextInfo.matchRequestId || contextInfo.matchId,
  );
  const contextText = contextInfo.practiceId
    ? "Đang đặt sân liên kết với buổi tập của bạn"
    : "Đang đặt sân liên kết với kèo / trận đấu của bạn";

  return (
    <aside className="cd-booking-card" aria-label="Đặt sân">
      <div className="cd-booking-card__head">
        <div className="cd-booking-card__price">
          <strong>{formatVnd(court?.pricePerHour)}</strong>
          <span>/ giờ</span>
        </div>

        <a href="#court-reviews" className="cd-booking-card__rating">
          <Star size={14} className="cd-star-fill" />
          <strong>{totalReviews > 0 ? avgOverall.toFixed(1) : "Mới"}</strong>
          {totalReviews > 0 && (
            <span className="cd-muted">({totalReviews})</span>
          )}
        </a>
      </div>

      {hasContext && (
        <div className="cd-booking-card__context">
          <Sparkles size={15} />
          <span>{contextText}</span>
        </div>
      )}

      <div className="cd-booking-card__form">
        <div className="cd-field">
          <div className="cd-field__label-row">
            <label htmlFor="cd-play-date">
              <Calendar size={14} />
              <span>Ngày chơi</span>
            </label>
            <div className="cd-quick-dates">
              <button
                type="button"
                className={selectedDate === todayKey ? "is-active" : ""}
                onClick={() => onDateChange(todayKey)}
              >
                Hôm nay
              </button>
              <button
                type="button"
                className={selectedDate === tomorrowKey ? "is-active" : ""}
                onClick={() => onDateChange(tomorrowKey)}
              >
                Ngày mai
              </button>
            </div>
          </div>
          <input
            id="cd-play-date"
            type="date"
            min={todayKey}
            value={selectedDate}
            onChange={(e) => {
              if (e.target.value) onDateChange(e.target.value);
            }}
          />
        </div>

        <div className="cd-field-row">
          <div className="cd-field">
            <label htmlFor="cd-start-time">
              <Clock size={14} />
              <span>Bắt đầu</span>
            </label>
            <select
              id="cd-start-time"
              value={startTime}
              disabled={freeSlots.length === 0}
              onChange={(e) => onStartTimeChange(e.target.value)}
            >
              {freeSlots.length === 0 ? (
                <option value="">Hết giờ</option>
              ) : (
                freeSlots.map((slot) => (
                  <option key={slot.startLabel} value={slot.startLabel}>
                    {slot.startLabel}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="cd-field">
            <label htmlFor="cd-end-time">
              <Clock size={14} />
              <span>Kết thúc</span>
            </label>
            <select
              id="cd-end-time"
              value={endTime}
              disabled={endTimeOptions.length === 0}
              onChange={(e) => onEndTimeChange(e.target.value)}
            >
              {endTimeOptions.length === 0 ? (
                <option value="">—</option>
              ) : (
                endTimeOptions.map((label) => (
                  <option key={label} value={label}>
                    {label}
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        <div className="cd-field">
          <span className="cd-field__label">Mục đích đặt sân</span>
          <div className="cd-segmented" role="group" aria-label="Mục đích">
            {BOOKING_TYPE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={`cd-segmented__btn ${bookingType === opt.value ? "is-active" : ""}`}
                onClick={() => onBookingTypeChange(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="cd-field">
          <div className="cd-field__label-row">
            <span className="cd-field__label">
              <Users size={14} />
              <span>Số người chơi</span>
            </span>
            <span className="cd-field__hint">
              Tối đa {maxPlayers} (sân {court?.courtType})
            </span>
          </div>

          <div className="cd-stepper">
            <button
              type="button"
              disabled={playerCount <= MIN_PLAYERS}
              onClick={() =>
                onPlayerCountChange(Math.max(MIN_PLAYERS, playerCount - 1))
              }
              aria-label="Giảm số người"
            >
              <Minus size={15} />
            </button>
            <span className="cd-stepper__val">{playerCount} người</span>
            <button
              type="button"
              disabled={playerCount >= maxPlayers}
              onClick={() =>
                onPlayerCountChange(Math.min(maxPlayers, playerCount + 1))
              }
              aria-label="Tăng số người"
            >
              <Plus size={15} />
            </button>
          </div>
        </div>
      </div>

      {summary.isValid ? (
        <div className="cd-booking-card__summary">
          <div className="cd-summary-line">
            <span>
              {startTime} → {endTime} ({summary.durationHours} tiếng)
            </span>
            <span>
              {formatVnd(summary.unitPrice)} × {summary.durationHours}h
            </span>
          </div>
          <div className="cd-summary-divider" />
          <div className="cd-summary-line is-total">
            <strong>Tạm tính</strong>
            <strong>{formatVnd(summary.subtotal)}</strong>
          </div>
          <div className="cd-summary-note">
            Nhập mã giảm giá (nếu có) ở bước thanh toán
          </div>
        </div>
      ) : (
        <div className="cd-booking-card__empty">
          <AlertCircle size={15} />
          <span>Không còn khung giờ trống trong ngày đã chọn.</span>
        </div>
      )}

      <button
        type="button"
        className="cd-btn-primary cd-booking-card__cta"
        disabled={!canProceed}
        onClick={onContinue}
      >
        <span>{ctaLabel}</span>
        {canProceed && <ArrowRight size={17} />}
      </button>

      <p className="cd-booking-card__hint">
        <ShieldCheck size={14} />
        <span>Chưa trừ tiền ở bước này</span>
      </p>
    </aside>
  );
}
