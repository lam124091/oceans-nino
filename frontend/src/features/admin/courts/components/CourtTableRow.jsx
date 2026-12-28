// Hiển thị đúng 1 dòng <tr> và các nút thao tác của dòng đó

import {
  CheckCircle2,
  Clock,
  Edit3,
  ImageOff,
  MapPin,
  Star,
  Trash2,
  Wrench,
} from "lucide-react";

import {
  ENV_LABELS,
  formatVnd,
  REGION_LABELS,
  STATUS_META,
} from "../utils/courtHelpers";

export default function CourtTableRow({
  court,
  isBusy,
  onEdit,
  onQuickStatus,
  onDelete,
}) {
  const statusMeta = STATUS_META[court.status] || STATUS_META.AVAILABLE;
  const thumb = court.images?.[0]?.url || "";
  const avg = Number(court.ratingStats?.avgOverall || 0);
  const totalReviews = Number(court.ratingStats?.totalReviews || 0);

  return (
    <tr>
      <td>
        <div className="ac-court-cell">
          <div className="ac-thumb">
            {thumb ? (
              <img
                src={thumb}
                alt={court.name}
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            ) : (
              <ImageOff size={18} />
            )}
          </div>
          <div className="ac-court-info">
            <strong>{court.name}</strong>
            <span>
              <MapPin size={12} />
              {[
                court.address?.street,
                court.address?.city,
                court.address?.province,
              ]
                .filter(Boolean)
                .join(", ")}
            </span>
          </div>
        </div>
      </td>

      <td>
        <div className="ac-tags">
          <span className="ac-tag is-region">
            {REGION_LABELS[court.region] || court.region}
          </span>
          <span className="ac-tag">{court.courtType}</span>
          <span className="ac-tag">
            {ENV_LABELS[court.environment] || court.environment}
          </span>
        </div>
      </td>

      <td>
        <div className="ac-price">
          <strong>{formatVnd(court.pricePerHour)}</strong>
          <span>/ giờ</span>
        </div>
        <div className="ac-hours">
          <Clock size={12} />
          <span>
            {court.operatingHours?.openTime || "--:--"} –{" "}
            {court.operatingHours?.closeTime || "--:--"}
          </span>
        </div>
      </td>

      <td>
        <div className="ac-rating">
          <Star size={14} className="ac-star" />
          <strong>{avg > 0 ? avg.toFixed(1) : "—"}</strong>
          <span>({totalReviews})</span>
        </div>
      </td>

      <td>
        <span className={`ac-status ${statusMeta.cls}`}>
          {statusMeta.label}
        </span>
      </td>

      <td className="ac-col-actions">
        <div className="ac-row-actions">
          <button
            type="button"
            className="ac-icon-btn"
            title="Chỉnh sửa"
            onClick={() => onEdit(court)}
            disabled={isBusy}
          >
            <Edit3 size={15} />
          </button>

          {court.status === "AVAILABLE" && (
            <button
              type="button"
              className="ac-icon-btn is-warn"
              title="Chuyển sang bảo trì"
              onClick={() =>
                onQuickStatus(
                  court,
                  "MAINTENANCE",
                  `Đã chuyển "${court.name}" sang bảo trì.`,
                )
              }
              disabled={isBusy}
            >
              <Wrench size={15} />
            </button>
          )}

          {(court.status === "MAINTENANCE" || court.status === "INACTIVE") && (
            <button
              type="button"
              className="ac-icon-btn is-ok"
              title={
                court.status === "INACTIVE" ? "Khôi phục sân" : "Mở lại sân"
              }
              onClick={() =>
                onQuickStatus(
                  court,
                  "AVAILABLE",
                  `Đã mở lại sân "${court.name}".`,
                )
              }
              disabled={isBusy}
            >
              <CheckCircle2 size={15} />
            </button>
          )}

          {court.status !== "INACTIVE" && (
            <button
              type="button"
              className="ac-icon-btn is-danger"
              title="Ngưng hoạt động (xóa mềm)"
              onClick={() => onDelete(court)}
              disabled={isBusy}
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}
