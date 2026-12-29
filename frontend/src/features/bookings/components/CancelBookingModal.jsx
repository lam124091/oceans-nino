import { formatShortCode } from "../utils/myBookingsHelpers";

export default function CancelBookingModal({
  target,
  reason,
  loading,
  onChangeReason,
  onConfirm,
  onClose,
}) {
  if (!target) return null;
  const { booking, cancelPolicy } = target;
  const toneCls =
    cancelPolicy.tone === "danger"
      ? "is-danger"
      : cancelPolicy.tone === "warn"
        ? "is-warn"
        : "is-safe";

  return (
    <div
      className="mb-modal-overlay"
      onClick={(e) => e.target === e.currentTarget && !loading && onClose()}
    >
      <div className="mb-modal is-sm">
        <div className="mb-modal__head">
          <h3>
            Xác nhận hủy đơn{" "}
            <span className="mb-detail-mono">
              {formatShortCode(booking._id)}
            </span>
          </h3>
          <button
            type="button"
            className="mb-modal__close"
            disabled={loading}
            onClick={onClose}
            aria-label="Đóng"
          >
            ×
          </button>
        </div>

        <div className="mb-modal__body">
          <div className={`mb-policy-alert ${toneCls}`}>
            <strong>{cancelPolicy.title}</strong>
            <p>{cancelPolicy.description}</p>
          </div>

          <div className="mb-field">
            <label className="mb-field__label" htmlFor="mb-cancel-reason">
              Lý do hủy (không bắt buộc, {reason.length}/300)
            </label>
            <textarea
              id="mb-cancel-reason"
              className="mb-textarea"
              rows={3}
              maxLength={300}
              value={reason}
              onChange={(e) => onChangeReason(e.target.value)}
              placeholder="Ví dụ: Đội bị thiếu người, đổi lịch tập..."
            />
          </div>

          <div className="mb-modal__foot">
            <button
              type="button"
              className="mb-btn mb-btn-ghost"
              disabled={loading}
              onClick={onClose}
            >
              Quay lại
            </button>
            <button
              type="button"
              className="mb-btn mb-btn-danger"
              disabled={loading}
              onClick={onConfirm}
            >
              {loading ? "Đang hủy..." : "Chắc chắn hủy"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
