import {
  Check,
  LogOut,
  MapPin,
  Pencil,
  Shield,
  Trophy,
  UserPlus,
  Users,
} from "lucide-react";

import {
  formatArea,
  getInitials,
  getLogoUrl,
  readTeamRank,
  readTeamStats,
  SKILL_LABEL_MAP,
} from "../utils/teamHelpers";

export default function TeamHeaderCard({
  team,
  membersCount,
  captainName,
  isMember,
  isCaptain,
  myPendingRequest,
  actionLoading,
  onOpenEdit,
  onOpenJoin,
  onCancelMyRequest,
  onLeaveTeam,
}) {
  const logoUrl = getLogoUrl(team.logo);
  const rank = readTeamRank(team);
  const { wins, losses, total, winRate } = readTeamStats(team);
  const skillLabel =
    SKILL_LABEL_MAP[team.skillLevel] || team.skillLevel || "Phong trào";
  const isActive = team.status === "ACTIVE";

  return (
    <header className="tm-header-card">
      <div className="tm-header-card__left">
        <div className="tm-logo-box is-lg">
          {logoUrl ? (
            <img src={logoUrl} alt={team.name} />
          ) : (
            getInitials(team.name)
          )}
        </div>

        <div className="tm-header-card__info">
          <div className="tm-header-card__badges">
            <span className="tm-badge is-sky">{skillLabel}</span>
            {rank && (
              <span className="tm-badge is-rank">
                <Trophy size={11} />
                Top #{rank}
              </span>
            )}
            {isActive ? (
              <span
                className={`tm-badge ${team.isRecruiting ? "is-green" : "is-neutral"}`}
              >
                {team.isRecruiting ? "Đang tuyển" : "Đủ quân"}
              </span>
            ) : (
              <span className="tm-badge is-danger">Đã giải tán</span>
            )}
          </div>

          <h1 className="tm-header-card__name">{team.name}</h1>

          <div className="tm-header-card__meta">
            <span className="tm-header-card__meta-item">
              <MapPin size={14} />
              <span>{formatArea(team.area)}</span>
            </span>
            <span className="tm-header-card__dot">·</span>
            <span className="tm-header-card__meta-item">
              <Users size={14} />
              <span>{membersCount} thành viên</span>
            </span>
            <span className="tm-header-card__dot">·</span>
            <span className="tm-header-card__meta-item">
              <Trophy size={14} />
              <span>
                {wins}W - {losses}L{total > 0 ? ` (${winRate}%)` : ""}
              </span>
            </span>
          </div>

          <div className="tm-header-card__captain">
            <Shield size={14} />
            <span>
              Đội trưởng: <strong>{captainName || "Chưa cập nhật"}</strong>
            </span>
          </div>

          <p className="tm-header-card__desc">
            {team.description?.trim() || "Đội bóng chưa cập nhật mô tả."}
          </p>
        </div>
      </div>

      {isActive && (
        <div className="tm-header-card__actions">
          {isCaptain && (
            <button
              type="button"
              className="tm-btn tm-btn-outline"
              disabled={actionLoading}
              onClick={onOpenEdit}
            >
              <Pencil size={14} />
              <span>Chỉnh sửa đội</span>
            </button>
          )}

          {isMember && !isCaptain && (
            <>
              <span className="tm-badge is-green">
                <Check size={12} />
                Thành viên đội
              </span>
              <button
                type="button"
                className="tm-btn tm-btn-sm tm-btn-danger-outline"
                disabled={actionLoading}
                onClick={onLeaveTeam}
              >
                <LogOut size={13} />
                <span>Rời đội</span>
              </button>
            </>
          )}

          {!isMember && myPendingRequest && (
            <>
              <span className="tm-badge is-amber">Đã gửi đơn chờ duyệt</span>
              <button
                type="button"
                className="tm-btn tm-btn-sm tm-btn-danger-outline"
                disabled={actionLoading}
                onClick={() => onCancelMyRequest(myPendingRequest._id)}
              >
                Hủy đơn
              </button>
            </>
          )}

          {!isMember && !myPendingRequest && team.isRecruiting && (
            <button
              type="button"
              className="tm-btn tm-btn-primary"
              disabled={actionLoading}
              onClick={onOpenJoin}
            >
              <UserPlus size={15} />
              <span>Xin gia nhập đội</span>
            </button>
          )}
        </div>
      )}
    </header>
  );
}
