import { ChevronLeft, ChevronRight } from "lucide-react";

import "../styles/courts-pagination.css";

export default function CourtsPagination({
  pagination,
  loading,
  onPageChange,
}) {
  if (loading || pagination.totalPages <= 1) return null;

  return (
    <div className="ac-pagination">
      <span>
        Trang <strong>{pagination.page}</strong> / {pagination.totalPages} (
        {pagination.total} sân)
      </span>
      <div className="ac-page-btns">
        <button
          type="button"
          disabled={pagination.page <= 1}
          onClick={() => onPageChange(pagination.page - 1)}
          aria-label="Trang trước"
        >
          <ChevronLeft size={16} />
        </button>
        <button
          type="button"
          disabled={pagination.page >= pagination.totalPages}
          onClick={() => onPageChange(pagination.page + 1)}
          aria-label="Trang tiếp theo"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
