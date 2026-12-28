import { Plus, RefreshCw } from "lucide-react";

import "../styles/courts-header.css";
import "../styles/courts-shared.css";

export default function CourtsHeader({
  total,
  loading,
  onRefresh,
  onCreate,
}) {
  return (
    <div className="ac-header">
      <div>
        <p className="ac-subtitle">
          Tổng cộng <strong>{total}</strong> sân theo bộ lọc hiện tại
        </p>
      </div>
      <div className="ac-header-actions">
        <button
          type="button"
          className="ac-btn ac-btn-ghost"
          onClick={onRefresh}
          disabled={loading}
        >
          <RefreshCw size={15} className={loading ? "ac-spin" : ""} />
          <span>Làm mới</span>
        </button>
        <button
          type="button"
          className="ac-btn ac-btn-primary"
          onClick={onCreate}
        >
          <Plus size={16} />
          <span>Thêm sân mới</span>
        </button>
      </div>
    </div>
  );
}
