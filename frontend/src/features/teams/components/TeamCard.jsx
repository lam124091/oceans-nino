import { Link } from "react-router-dom";

import {
  formatArea,
  getInitials,
  getLogoUrl,
  readTeamStats,
  SKILL_LABEL_MAP,
} from "../utils/teamHelpers";

export default function TeamCard({ team }) {
  const logoUrl = getLogoUrl(team.logo);
  const { wins, losses } = readTeamStats(team);
  const rank = team.rank ?? team.stats?.rank ?? null;

  return (
    <Link to={`/teams/${team._id}`} className="tm-team-card">
      {/* Hàng 1: Logo trái + Tên đội & khu vực bên phải */}
      <div className="tm-team-card__top">
        <div className="tm-logo-box">
          {logoUrl ? (
            <img src={logoUrl} alt={team.name} />
          ) : (
            getInitials(team.name)
          )}
        </div>
        <div className="tm-team-card__heading">
          <h2>{team.name}</h2>
          <p>{formatArea(team.area)}</p>
        </div>
      </div>

      {/* Hàng 2: Badge trình độ + Tuyển quân + Top #X (nếu có) */}
      <div className="tm-team-card__badges">
        <span className="tm-badge is-sky">
          {SKILL_LABEL_MAP[team.skillLevel] || team.skillLevel || "Phong trào"}
        </span>
        <span
          className={`tm-badge ${
            team.isRecruiting ? "is-green" : "is-neutral"
          }`}
        >
          {team.isRecruiting ? "Đang tuyển" : "Đủ quân"}
        </span>
        {rank ? <span className="tm-badge is-rank">Top #{rank}</span> : null}
      </div>

      {/* Hàng 3: Mô tả ngắn */}
      <p className="tm-team-card__desc">
        {team.description?.trim() || "Chưa có mô tả đội."}
      </p>

      {/* Hàng 4: Footer W/L & Xem đội */}
      <div className="tm-team-card__foot">
        <span>
          W/L:{" "}
          <strong>
            {wins} - {losses}
          </strong>
        </span>
        <span className="tm-team-card__link">Xem đội →</span>
      </div>
    </Link>
  );
}
