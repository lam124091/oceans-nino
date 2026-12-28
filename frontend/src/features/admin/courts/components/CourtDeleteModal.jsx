import { X } from "lucide-react";

import "../styles/courts-shared.css";

export default function CourtDeleteModal({
  court,
  busy,
  onClose,
  onConfirm,
}) {
  if (!court) return null;

  const closeIfIdle = () => {
    if (!busy) onClose();
  };

  return (
    <div className="ac-modal-overlay" onClick={closeIfIdle}>
      <div
        className="ac-modal ac-modal-sm"
        role="dialog"
        aria-modal="true"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="ac-modal-head">
          <h2>Ngưng hoạt động sân?</h2>
          <button
            type="button"
            className="ac-close-btn"
            onClick={closeIfIdle}
            disabled={busy}
            aria-label="Đóng"
          >
            <X size={18} />
          </button>
        </div>
        <div className="ac-modal-body">
          <p className="ac-confirm-text">
            Sân <strong>{court.name}</strong> sẽ chuyển sang trạng thái{" "}
            <strong>INACTIVE</strong> (xóa mềm để giữ lịch sử đặt sân cũ). Bạn
            có thể khôi phục lại trong tab <em>Đã ngưng</em>.
          </p>
          <div className="ac-modal-foot">
            <button
              type="button"
              className="ac-btn ac-btn-ghost"
              onClick={closeIfIdle}
              disabled={busy}
            >
              Hủy
            </button>
            <button
              type="button"
              className="ac-btn ac-btn-danger"
              onClick={onConfirm}
              disabled={busy}
            >
              {busy ? "Đang xử lý..." : "Xác nhận ngưng"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
