import {
  ArrowRight,
  ArrowRightLeft,
  Calendar,
  Clock,
  MapPin,
  Plus,
  Trash2,
  Trophy,
} from "lucide-react";
import { Link } from "react-router-dom";

import {
  formatDateParts,
  formatDateTimeRange,
  formatTimeRange,
  getCompletedMatches,
  getInitials,
  getLogoUrl,
  pickNextMatch,
  pickNextPractice,
  readMatchScore,
  readTeamStats,
} from "../utils/teamHelpers";

function MatchupRow({ match, mode = "upcoming" }) {
  const nameA = match.teamAId?.name || "Đội A";
  const nameB = match.teamBId?.name || "Đội B";
  const logoA = getLogoUrl(match.teamAId?.logo);
  const logoB = getLogoUrl(match.teamBId?.logo);
  const { scoreA, scoreB, hasScore } = readMatchScore(match);
  const isCompleted = mode === "completed" || match.status === "COMPLETED";

  return (
    <Link to={`/matches/${match._id}`} className="tm-matchup-card">
      <div className="tm-matchup-side">
        <div className="tm-logo-box is-sm">
          {logoA ? <img src={logoA} alt={nameA} /> : getInitials(nameA)}
        </div>
        <span className="tm-matchup-name">{nameA}</span>
      </div>

      <div className="tm-matchup-center">
        <div className="tm-matchup-date">
          {formatDateTimeRange(match.startTime, match.endTime)} ·{" "}
          {match.matchFormat || "5x5"}
        </div>
        {isCompleted && hasScore ? (
          <div className="tm-matchup-score">
            {scoreA} – {scoreB}
          </div>
        ) : (
          <div className="tm-matchup-vs">VS</div>
        )}
        <div className="tm-matchup-loc">
          <MapPin size={12} />
          <span>
            {match.courtId?.name || match.location || "Chưa chốt sân"}
          </span>
        </div>
      </div>

      <div className="tm-matchup-side is-right">
        <span className="tm-matchup-name">{nameB}</span>
        <div className="tm-logo-box is-sm">
          {logoB ? <img src={logoB} alt={nameB} /> : getInitials(nameB)}
        </div>
      </div>

      <span className="tm-matchup-cta">
        <span>{isCompleted ? "Xem kết quả" : "Xem trận"}</span>
        <ArrowRight size={14} />
      </span>
    </Link>
  );
}

export default function TeamOverviewTab({
  team,
  membersCount,
  practices = [],
  matches = [],
  isMember,
  isCaptain,
  actionLoading,
  onOpenTransfer,
  onDisbandTeam,
  onOpenCreatePractice,
  onOpenCreateMatchReq,
}) {
  const { wins, losses, total, winRate } = readTeamStats(team);
  const isActive = team.status === "ACTIVE";

  const nextPractice = isMember ? pickNextPractice(practices) : null;
  const nextMatch = isMember ? pickNextMatch(matches) : null;
  const completedMatches = getCompletedMatches(matches).slice(0, 5);

  const practiceDate = nextPractice
    ? formatDateParts(nextPractice.startTime)
    : null;
  const joinedCount =
    nextPractice?.joinedCount ??
    nextPractice?.participantsCount ??
    nextPractice?.currentPlayers ??
    null;
  const maxPlayers = Number(nextPractice?.maxPlayers) || 0;
  const fillPct =
    joinedCount !== null && maxPlayers > 0
      ? Math.min(100, Math.round((joinedCount / maxPlayers) * 100))
      : 0;

  return (
    <div className="tm-overview-stack">
      {/* Row 1: Thành viên -> Buổi tập sắp tới + Team Stats | Người ngoài -> Team Stats full-width */}
      {isMember ? (
        <div className="tm-overview-row">
          <section className="tm-panel">
            <div className="tm-panel__head">
              <div>
                <span className="tm-panel__eyebrow">Buổi tập kế tiếp</span>
                <h2 className="tm-panel__title">Buổi tập sắp tới</h2>
              </div>
              <Calendar size={18} className="tm-panel__icon" />
            </div>

            {nextPractice ? (
              <div className="tm-next-practice">
                <div className="tm-date-box">
                  <span className="tm-date-box__day">{practiceDate.day}</span>
                  <span className="tm-date-box__mon">{practiceDate.month}</span>
                </div>

                <div className="tm-next-practice__body">
                  <div className="tm-next-practice__title-row">
                    <span className="tm-next-practice__title">
                      {nextPractice.title}
                    </span>
                    <span
                      className={`tm-badge ${
                        nextPractice.visibility === "PUBLIC"
                          ? "is-sky"
                          : "is-neutral"
                      }`}
                    >
                      {nextPractice.visibility === "PUBLIC"
                        ? "Mở tuyển ngoài"
                        : "Nội bộ"}
                    </span>
                    {nextPractice.myStatus === "JOINED" && (
                      <span className="tm-badge is-green">Đã điểm danh</span>
                    )}
                  </div>

                  <div className="tm-next-practice__meta">
                    <span className="tm-meta-inline">
                      <Clock size={13} />
                      <span>
                        {formatTimeRange(
                          nextPractice.startTime,
                          nextPractice.endTime,
                        )}
                      </span>
                    </span>
                    <span className="tm-meta-inline">
                      <MapPin size={13} />
                      <span>
                        {nextPractice.courtId?.name ||
                          nextPractice.location ||
                          "Chưa chốt sân"}
                      </span>
                    </span>
                  </div>

                  {joinedCount !== null && maxPlayers > 0 && (
                    <div className="tm-progress-row">
                      <div className="tm-progress-track">
                        <div
                          className="tm-progress-fill"
                          style={{ width: `${fillPct}%` }}
                        />
                      </div>
                      <span>
                        {joinedCount}/{maxPlayers} người tham gia
                      </span>
                    </div>
                  )}
                </div>

                <Link
                  to={`/practices/${nextPractice._id}`}
                  className="tm-btn tm-btn-navy tm-btn-sm"
                >
                  Xem buổi tập
                </Link>
              </div>
            ) : (
              <div className="tm-inline-empty">
                <span>Đội hiện chưa có buổi tập nào sắp diễn ra.</span>
                {isCaptain && isActive && (
                  <button
                    type="button"
                    className="tm-btn tm-btn-sm tm-btn-soft"
                    onClick={onOpenCreatePractice}
                  >
                    <Plus size={14} />
                    <span>Tạo buổi tập</span>
                  </button>
                )}
              </div>
            )}
          </section>

          <aside className="tm-panel tm-stats-panel">
            <div className="tm-panel__head">
              <div>
                <span className="tm-panel__eyebrow">Thành tích</span>
                <h2 className="tm-panel__title">Team Stats</h2>
              </div>
              <Trophy size={18} className="tm-panel__icon" />
            </div>

            <div className="tm-stats-strip">
              <div className="tm-stats-item is-win">
                <span className="tm-stats-item__val">{wins}</span>
                <span className="tm-stats-item__label">Thắng</span>
              </div>
              <div className="tm-stats-item is-loss">
                <span className="tm-stats-item__val">{losses}</span>
                <span className="tm-stats-item__label">Thua</span>
              </div>
              <div className="tm-stats-item">
                <span className="tm-stats-item__val">{winRate}%</span>
                <span className="tm-stats-item__label">Tỉ lệ thắng</span>
              </div>
            </div>

            <div className="tm-stats-meta">
              Tổng cộng {total} trận chính thức đã chốt
            </div>

            {isActive && isCaptain && (
              <div className="tm-stats-actions">
                <button
                  type="button"
                  className="tm-btn tm-btn-sm tm-btn-outline"
                  disabled={actionLoading || membersCount < 2}
                  title={
                    membersCount < 2
                      ? "Cần ít nhất 2 thành viên để chuyển quyền"
                      : ""
                  }
                  onClick={onOpenTransfer}
                >
                  <ArrowRightLeft size={13} />
                  <span>Chuyển đội trưởng</span>
                </button>
                <button
                  type="button"
                  className="tm-btn tm-btn-sm tm-btn-danger-outline"
                  disabled={actionLoading}
                  onClick={onDisbandTeam}
                >
                  <Trash2 size={13} />
                  <span>Giải tán đội</span>
                </button>
              </div>
            )}
          </aside>
        </div>
      ) : (
        <section className="tm-panel tm-stats-panel">
          <div className="tm-panel__head">
            <div>
              <span className="tm-panel__eyebrow">Thành tích</span>
              <h2 className="tm-panel__title">Team Stats</h2>
            </div>
            <Trophy size={18} className="tm-panel__icon" />
          </div>

          <div className="tm-stats-strip is-four">
            <div className="tm-stats-item is-win">
              <span className="tm-stats-item__val">{wins}</span>
              <span className="tm-stats-item__label">Thắng</span>
            </div>
            <div className="tm-stats-item is-loss">
              <span className="tm-stats-item__val">{losses}</span>
              <span className="tm-stats-item__label">Thua</span>
            </div>
            <div className="tm-stats-item">
              <span className="tm-stats-item__val">{winRate}%</span>
              <span className="tm-stats-item__label">Tỉ lệ thắng</span>
            </div>
            <div className="tm-stats-item">
              <span className="tm-stats-item__val">{total}</span>
              <span className="tm-stats-item__label">Trận đã chốt</span>
            </div>
          </div>
        </section>
      )}

      {/* Row 2 Full-width: Thành viên -> Trận sắp tới | Người ngoài -> Kết quả COMPLETED */}
      {isMember ? (
        <section className="tm-panel">
          <div className="tm-panel__head">
            <div>
              <span className="tm-panel__eyebrow">Trận đấu kế tiếp</span>
              <h2 className="tm-panel__title">Trận đấu sắp tới</h2>
            </div>
            <Trophy size={18} className="tm-panel__icon" />
          </div>

          {nextMatch ? (
            <MatchupRow match={nextMatch} mode="upcoming" />
          ) : (
            <div className="tm-inline-empty">
              <span>Đội hiện chưa có trận đấu nào sắp diễn ra.</span>
              {isCaptain && isActive && (
                <button
                  type="button"
                  className="tm-btn tm-btn-sm tm-btn-primary"
                  onClick={onOpenCreateMatchReq}
                >
                  <Plus size={14} />
                  <span>Tạo kèo đấu</span>
                </button>
              )}
            </div>
          )}
        </section>
      ) : (
        <section className="tm-panel">
          <div className="tm-panel__head">
            <div>
              <span className="tm-panel__eyebrow">Thành tích công khai</span>
              <h2 className="tm-panel__title">Kết quả các trận đã đấu</h2>
            </div>
            <Trophy size={18} className="tm-panel__icon" />
          </div>

          {completedMatches.length > 0 ? (
            <div className="tm-results-list">
              {completedMatches.map((m) => (
                <MatchupRow key={m._id} match={m} mode="completed" />
              ))}
            </div>
          ) : (
            <div className="tm-inline-empty">
              <span>Đội chưa có kết quả trận đấu chính thức nào.</span>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
