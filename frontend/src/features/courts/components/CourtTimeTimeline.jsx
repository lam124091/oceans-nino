import { Clock } from "lucide-react";

import { toMinutes } from "../../../utils/courtShared";
import { formatDateVi, isRangeBlocked } from "../utils/courtDetailHelpers";

import "../styles/court-timeline.css";

export default function CourtTimeTimeline({
  slots = [],
  selectedDate = "",
  loading = false,
  error = "",
  startTime = "",
  endTime = "",
  onSelectRange,
}) {
  const startMin = toMinutes(startTime);
  const endMin = toMinutes(endTime);
  const selectedHours =
    startMin >= 0 && endMin > startMin ? (endMin - startMin) / 60 : 0;

  const handleSlotClick = (slot) => {
    if (slot.isDisabled) return;

    if (!startTime || !endTime || endMin - startMin > 60) {
      onSelectRange(slot.startLabel, slot.endLabel);
      return;
    }

    if (slot.startMin > startMin) {
      if (isRangeBlocked(slots, startTime, slot.endLabel)) {
        onSelectRange(slot.startLabel, slot.endLabel);
      } else {
        onSelectRange(startTime, slot.endLabel);
      }
      return;
    }

    onSelectRange(slot.startLabel, slot.endLabel);
  };

  return (
    <section className="cd-section">
      <div className="cd-section__head">
        <div>
          <h2 className="cd-section__title cd-title-icon">
            <Clock size={19} />
            <span>Khung giờ còn trống</span>
          </h2>
          <p className="cd-section__sub">
            Ngày {formatDateVi(selectedDate)} · Bấm 1 ô để chọn 1 giờ, bấm thêm
            ô sau để kéo dài thời gian.
          </p>
        </div>

        {selectedHours > 0 && (
          <div className="cd-timeline__picked-pill">
            {startTime} – {endTime} ({selectedHours} giờ)
          </div>
        )}
      </div>

      <div className="cd-timeline__legend">
        <span className="cd-legend-item">
          <span className="cd-legend-dot is-free" /> Còn trống
        </span>
        <span className="cd-legend-item">
          <span className="cd-legend-dot is-selected" /> Đang chọn
        </span>
        <span className="cd-legend-item">
          <span className="cd-legend-dot is-booked" /> Đã đặt
        </span>
        <span className="cd-legend-item">
          <span className="cd-legend-dot is-past" /> Đã qua giờ
        </span>
      </div>

      {loading ? (
        <div className="cd-timeline__grid">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="cd-slot-skeleton cd-shimmer" />
          ))}
        </div>
      ) : error ? (
        <div className="cd-timeline__hint is-error">{error}</div>
      ) : slots.length === 0 ? (
        <div className="cd-timeline__hint">Chưa có khung giờ hoạt động.</div>
      ) : (
        <div className="cd-timeline__grid">
          {slots.map((slot) => {
            const isSelected =
              startMin >= 0 &&
              endMin > startMin &&
              slot.startMin >= startMin &&
              slot.endMin <= endMin;

            const cls = [
              "cd-slot",
              slot.isBooked ? "is-booked" : "",
              slot.isPast && !slot.isBooked ? "is-past" : "",
              isSelected ? "is-selected" : "",
            ]
              .filter(Boolean)
              .join(" ");

            return (
              <button
                key={slot.startLabel}
                type="button"
                className={cls}
                disabled={slot.isDisabled}
                onClick={() => handleSlotClick(slot)}
                title={
                  slot.isBooked
                    ? "Khung giờ đã có người đặt"
                    : slot.isPast
                      ? "Khung giờ đã qua"
                      : `Chọn ${slot.startLabel} – ${slot.endLabel}`
                }
              >
                <span className="cd-slot__time">{slot.startLabel}</span>
                <span className="cd-slot__sub">
                  {slot.isBooked
                    ? "Đã đặt"
                    : slot.isPast
                      ? "Đã qua"
                      : slot.endLabel}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
