// Quản lý 4 trạng thái hiển thị của bảng: đang tải, lỗi, trống, có dữ liệu.

import { AlertTriangle, MapPin } from "lucide-react";

import "../styles/courts-shared.css";
import "../styles/courts-table.css";
import CourtTableRow from "./CourtTableRow";

export default function CourtsTable({
  courts,
  loading,
  errorMsg,
  busyId,
  hasActiveFilters,
  onRetry,
  onResetFilters,
  onEdit,
  onQuickStatus,
  onDelete,
}) {
  if (loading) {
    return (
      <div className="ac-state">
        <div className="ac-spinner" />
        <span>Đang tải danh sách sân...</span>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="ac-state is-error">
        <AlertTriangle size={22} />
        <span>{errorMsg}</span>
        <button type="button" className="ac-btn ac-btn-ghost" onClick={onRetry}>
          Thử lại
        </button>
      </div>
    );
  }

  if (courts.length === 0) {
    return (
      <div className="ac-state">
        <MapPin size={26} />
        <span>Không tìm thấy sân bóng phù hợp.</span>
        {hasActiveFilters && (
          <button
            type="button"
            className="ac-btn ac-btn-ghost"
            onClick={onResetFilters}
          >
            Xóa bộ lọc
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="ac-table-wrap">
      <table className="ac-table">
        <thead>
          <tr>
            <th>Sân bóng</th>
            <th>Khu vực & Loại</th>
            <th>Giá & Giờ mở cửa</th>
            <th>Đánh giá</th>
            <th>Trạng thái</th>
            <th className="ac-col-actions">Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {courts.map((court) => (
            <CourtTableRow
              key={court._id}
              court={court}
              isBusy={busyId === court._id}
              onEdit={onEdit}
              onQuickStatus={onQuickStatus}
              onDelete={onDelete}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
