import { formatShortCode } from "../utils/myBookingsHelpers";

function StarRatingInput({ label, value, onChange }) {
  return (
    <div className="mb-rating-row">
      <span className="mb-rating-label">{label}</span>
      <div className="mb-stars">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            className={`mb-star-btn ${star <= value ? "is-filled" : ""}`}
            aria-label={`${label} ${star} sao`}
          >
            ★
          </button>
        ))}
        <span className="mb-rating-score">{value}/5</span>
      </div>
    </div>
  );
}

export default function CourtReviewModal({
  target,
  form,
  loading,
  onChangeForm,
  onSubmit,
  onClose,
}) {
  if (!target) return null;
  const overall = (
    (form.facility + form.cleanliness + form.service) /
    3
  ).toFixed(1);

  return (
    <div
      className="mb-modal-overlay"
      onClick={(e) => e.target === e.currentTarget && !loading && onClose()}
    >
      <form className="mb-modal is-sm" onSubmit={onSubmit}>
        <div className="mb-modal__head">
          <h3>Đánh giá sân</h3>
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
          <p className="mb-modal__sub">
            {target.courtId?.name} · {formatShortCode(target._id)}
          </p>

          <div className="mb-rating-box">
            <StarRatingInput
              label="Cơ sở vật chất"
              value={form.facility}
              onChange={(v) => onChangeForm((f) => ({ ...f, facility: v }))}
            />
            <StarRatingInput
              label="Độ sạch sẽ"
              value={form.cleanliness}
              onChange={(v) => onChangeForm((f) => ({ ...f, cleanliness: v }))}
            />
            <StarRatingInput
              label="Dịch vụ"
              value={form.service}
              onChange={(v) => onChangeForm((f) => ({ ...f, service: v }))}
            />
            <div className="mb-rating-avg">
              <span>Điểm trung bình</span>
              <strong>★ {overall}</strong>
            </div>
          </div>

          <div className="mb-field">
            <label className="mb-field__label" htmlFor="mb-review-comment">
              Nhận xét
            </label>
            <textarea
              id="mb-review-comment"
              className="mb-textarea"
              rows={3}
              value={form.comment}
              onChange={(e) =>
                onChangeForm((f) => ({ ...f, comment: e.target.value }))
              }
              placeholder="Sàn đẹp, đèn sáng, chủ sân nhiệt tình..."
            />
          </div>

          <div className="mb-modal__foot">
            <button
              type="button"
              className="mb-btn mb-btn-ghost"
              disabled={loading}
              onClick={onClose}
            >
              Hủy
            </button>
            <button
              type="submit"
              className="mb-btn mb-btn-navy"
              disabled={loading}
            >
              {loading ? "Đang gửi..." : "Gửi đánh giá"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
