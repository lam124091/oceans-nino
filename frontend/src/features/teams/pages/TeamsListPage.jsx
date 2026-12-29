import { ChevronRight, Plus, Search, Users } from "lucide-react";
import { Link } from "react-router-dom";

import AppHeader from "../../../components/AppHeader";
import TeamCard from "../components/TeamCard";
import TeamFormModal from "../components/TeamFormModal";
import { useTeamsList } from "../hooks/useTeamsList";
import { SKILL_LEVELS } from "../utils/teamHelpers";

import "../styles/team-shared.css";
import "./TeamsListPage.css";
import "../styles/team-modals.css";

export default function TeamsListPage() {
  const {
    teams,
    pagination,
    loading,
    searchInput,
    setSearchInput,
    skillFilter,
    recruitingOnly,
    page,
    showCreate,
    setShowCreate,
    createLoading,
    toast,
    updateFilters,
    handleSearchSubmit,
    handleCreateTeam,
  } = useTeamsList();

  return (
    <div className="tm-page">
      <AppHeader />

      <main className="tm-container">
        <nav className="tm-breadcrumb" aria-label="Đường dẫn">
          <Link to="/">Trang chủ</Link>
          <ChevronRight size={14} />
          <span className="is-current">Đội bóng</span>
        </nav>

        <div className="tm-list-head">
          <div>
            <h1 className="tm-list-head__title">Đội bóng</h1>
            <p className="tm-list-head__sub">
              Tìm đội bóng rổ phù hợp để gia nhập hoặc tự lập đội làm đội
              trưởng.
            </p>
          </div>
          <button
            type="button"
            className="tm-btn tm-btn-primary"
            onClick={() => setShowCreate(true)}
          >
            <Plus size={16} />
            <span>Tạo đội mới</span>
          </button>
        </div>

        <form className="tm-filter-bar" onSubmit={handleSearchSubmit}>
          <div className="tm-search-wrap">
            <Search size={15} className="tm-search-icon" />
            <input
              className="tm-input"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm tên đội hoặc khu vực..."
            />
          </div>
          <select
            className="tm-select tm-filter-select"
            value={skillFilter}
            onChange={(e) => updateFilters({ skillLevel: e.target.value })}
          >
            <option value="">Tất cả trình độ</option>
            {SKILL_LEVELS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <label className="tm-filter-check">
            <input
              type="checkbox"
              checked={recruitingOnly}
              onChange={(e) =>
                updateFilters({ isRecruiting: e.target.checked })
              }
            />
            <span>Đang tuyển người</span>
          </label>
          <button type="submit" className="tm-btn tm-btn-navy">
            Tìm kiếm
          </button>
        </form>

        {loading ? (
          <div className="tm-card-grid">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="tm-skel-card" />
            ))}
          </div>
        ) : teams.length === 0 ? (
          <div className="tm-empty">
            <div className="tm-empty__icon">
              <Users size={20} />
            </div>
            <p className="tm-empty__title">Không tìm thấy đội bóng nào</p>
            <p className="tm-empty__desc">
              Thử đổi bộ lọc tìm kiếm hoặc tự tạo đội bóng đầu tiên của bạn.
            </p>
          </div>
        ) : (
          <div className="tm-card-grid">
            {teams.map((team) => (
              <TeamCard key={team._id} team={team} />
            ))}
          </div>
        )}

        {pagination.totalPages > 1 && (
          <div className="tm-pagination">
            <button
              type="button"
              className="tm-btn tm-btn-sm tm-btn-outline"
              disabled={page <= 1}
              onClick={() => updateFilters({ page: page - 1 })}
            >
              Trước
            </button>
            <span className="tm-pagination__text">
              Trang {pagination.page} / {pagination.totalPages}
            </span>
            <button
              type="button"
              className="tm-btn tm-btn-sm tm-btn-outline"
              disabled={page >= pagination.totalPages}
              onClick={() => updateFilters({ page: page + 1 })}
            >
              Sau
            </button>
          </div>
        )}
      </main>

      {showCreate && (
        <TeamFormModal
          loading={createLoading}
          onSubmit={handleCreateTeam}
          onClose={() => setShowCreate(false)}
        />
      )}

      {toast && (
        <div
          className={`tm-toast ${
            toast.type === "success" ? "is-success" : "is-error"
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
