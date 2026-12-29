import {
  formatCurrency,
  formatShortCode,
  ONLINE_METHODS,
} from "../utils/myBookingsHelpers";

export default function PayRemainingModal({
  target,
  method,
  loading,
  onChangeMethod,
  onConfirm,
  onClose,
}) {
  if (!target) return null;

  return (
    <div
      className="mb-modal-overlay"
      onClick={(e) => e.target === e.currentTarget && !loading && onClose()}
    >
      <div className="mb-modal is-sm">
        <div className="mb-modal__head">
          <h3>Thanh toán nốt 70%</h3>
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
            Đơn{" "}
            <strong className="mb-detail-mono">
              {formatShortCode(target.booking._id)}
            </strong>{" "}
            tại <strong>{target.booking.courtId?.name}</strong>.
          </p>

          <div className="mb-amount-box">
            <span className="mb-amount-box__label">Số tiền cần thanh toán</span>
            <strong className="mb-amount-box__val">
              {formatCurrency(target.remainingAmount)}
            </strong>
          </div>

          <div>
            <p className="mb-section-label">
              Phương thức Online (không áp dụng COD)
            </p>
            <div className="mb-method-grid">
              {ONLINE_METHODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  disabled={loading}
                  onClick={() => onChangeMethod(m)}
                  className={`mb-method-btn ${method === m ? "is-active" : ""}`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-modal__foot">
            <button
              type="button"
              className="mb-btn mb-btn-ghost"
              disabled={loading}
              onClick={onClose}
            >
              Đóng
            </button>
            <button
              type="button"
              className="mb-btn mb-btn-primary"
              disabled={loading}
              onClick={onConfirm}
            >
              {loading ? "Đang xử lý..." : "Xác nhận thanh toán"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
