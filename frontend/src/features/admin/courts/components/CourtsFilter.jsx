import { RotateCcw, Search, X } from "lucide-react";

import "../styles/courts-filter.css";
import "../styles/courts-shared.css";

export default function CourtsFilter({
  filters,
  hasActiveFilters,
  onChange,
  onReset,
}) {
  return (
    <div className="ac-toolbar">
      <div className="ac-search-wrap">
        <Search size={16} className="ac-search-icon" />
        <input
          type="text"
          placeholder="Tìm theo tên sân..."
          value={filters.searchInput}
          onChange={(event) => onChange({ searchInput: event.target.value })}
        />
        {filters.searchInput && (
          <button
            type="button"
            className="ac-search-clear"
            onClick={() => onChange({ searchInput: "" })}
            aria-label="Xóa từ khóa"
          >
            <X size={14} />
          </button>
        )}
      </div>

      <select
        value={filters.region}
        onChange={(event) => onChange({ region: event.target.value })}
      >
        <option value="">Mọi khu vực</option>
        <option value="NORTH">Miền Bắc</option>
        <option value="CENTRAL">Miền Trung</option>
        <option value="SOUTH">Miền Nam</option>
      </select>

      <select
        value={filters.type}
        onChange={(event) => onChange({ type: event.target.value })}
      >
        <option value="">Mọi loại sân</option>
        <option value="5x5">Sân 5x5</option>
        <option value="3x3">Sân 3x3</option>
      </select>

      <select
        value={filters.env}
        onChange={(event) => onChange({ env: event.target.value })}
      >
        <option value="">Trong nhà / Ngoài trời</option>
        <option value="INDOOR">Trong nhà</option>
        <option value="OUTDOOR">Ngoài trời</option>
      </select>

      {hasActiveFilters && (
        <button
          type="button"
          className="ac-btn ac-btn-ghost"
          onClick={onReset}
        >
          <RotateCcw size={14} />
          <span>Xóa lọc</span>
        </button>
      )}
    </div>
  );
}
