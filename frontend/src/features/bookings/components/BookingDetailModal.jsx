import {
  formatCurrency,
  PAYMENT_STATUS_META,
  PAYMENT_TYPE_LABEL,
} from "../utils/myBookingsHelpers";

export default function BookingDetailModal({ detail, onClose }) {
  if (!detail) return null;
  const { loading, booking, payments = [] } = detail;

  return (
    <div
      className="mb-modal-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="mb-modal">
        <div className="mb-modal__head">
          <h3>Chi tiết đơn &amp; giao dịch</h3>
          <button
            type="button"
            className="mb-modal__close"
            onClick={onClose}
            aria-label="Đóng"
          >
            ×
          </button>
        </div>

        <div className="mb-modal__body">
          {loading ? (
            <p className="mb-detail-loading">Đang tải chi tiết đơn...</p>
          ) : (
            <>
              <div className="mb-detail-box">
                <p className="mb-detail-row">
                  <span>Mã đơn đầy đủ:</span>
                  <strong className="mb-detail-mono">{booking._id}</strong>
                </p>
                <p className="mb-detail-row">
                  <span>Sân:</span>
                  <strong>{booking.courtId?.name || "Sân đã bị gỡ"}</strong>
                </p>
                <p className="mb-detail-row">
                  <span>Tổng tiền:</span>
                  <strong>{formatCurrency(booking.totalPrice)}</strong>
                </p>
                {booking.cancelReason && (
                  <p className="mb-detail-reason">
                    Lý do hủy: {booking.cancelReason}
                  </p>
                )}
              </div>

              <div>
                <h4 className="mb-section-label">
                  Lịch sử giao dịch ({payments.length})
                </h4>
                {payments.length === 0 ? (
                  <p className="mb-tx-empty">Chưa ghi nhận giao dịch nào.</p>
                ) : (
                  <div className="mb-tx-list">
                    {payments.map((p) => {
                      const pMeta = PAYMENT_STATUS_META[p.status] || {
                        label: p.status,
                        cls: "is-cancelled",
                      };
                      return (
                        <div key={p._id} className="mb-tx-item">
                          <div className="mb-tx-head">
                            <strong>
                              {PAYMENT_TYPE_LABEL[p.paymentType] ||
                                p.paymentType}{" "}
                              ({p.method})
                            </strong>
                            <span className={`mb-tx-status ${pMeta.cls}`}>
                              {pMeta.label}
                            </span>
                          </div>
                          <div className="mb-tx-row">
                            <span>Số tiền: {formatCurrency(p.amount)}</span>
                            {p.refundAmount > 0 && (
                              <span className="mb-tx-refund">
                                Hoàn: {formatCurrency(p.refundAmount)}
                              </span>
                            )}
                          </div>
                          {p.transactionRef && (
                            <p className="mb-tx-meta">
                              Mã GD: {p.transactionRef}
                            </p>
                          )}
                          {p.paidAt && (
                            <p className="mb-tx-meta">
                              Lúc: {new Date(p.paidAt).toLocaleString("vi-VN")}
                            </p>
                          )}
                          {p.note && <p className="mb-tx-note">{p.note}</p>}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
