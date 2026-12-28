import { useState } from "react";

import { Trophy } from "lucide-react";

import {
  RECRUITING_TEAMS,
  TOP_RANKINGS,
  TOP_TEAMS,
} from "../../data/mockHomeData";

import "../../styles/Teams.css";

export default function TeamsSection({ onAction }) {
  const [teamTab, setTeamTab] = useState("recruiting");
  const displayedTeams =
    teamTab === "recruiting" ? RECRUITING_TEAMS : TOP_TEAMS;

  return (
    <>
      {/* ===== SECTION ĐỘI BÓNG (1 BLOCK - 2 TAB) ===== */}
      <section className="home-section" id="teams">
        <div className="home-container">
          <div className="home-section-head">
            <div>
              <h2 className="home-section-title">Đội bóng</h2>
              <p className="home-section-sub">
                Tìm đội đang tuyển thành viên hoặc xem các đội có thành tích cao
                nhất
              </p>
            </div>

            <div className="home-teams-controls">
              <div
                className="home-tabs"
                role="tablist"
                aria-label="Phân loại đội bóng"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={teamTab === "recruiting"}
                  className={`home-tab-btn ${teamTab === "recruiting" ? "is-active" : ""}`}
                  onClick={() => setTeamTab("recruiting")}
                >
                  Đang tuyển quân
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={teamTab === "top"}
                  className={`home-tab-btn ${teamTab === "top" ? "is-active" : ""}`}
                  onClick={() => setTeamTab("top")}
                >
                  Đội nổi bật
                </button>
              </div>

              <a
                href="#teams"
                className="home-see-all"
                onClick={(e) => {
                  e.preventDefault();
                  onAction(
                    teamTab === "recruiting"
                      ? "Xem tất cả đội đang tuyển quân"
                      : "Xem tất cả đội bóng nổi bật",
                  );
                }}
              >
                Xem tất cả →
              </a>
            </div>
          </div>

          <div className="home-teams-grid">
            {displayedTeams.map((team) => (
              <article key={team.name} className="home-team-card">
                <div className="home-team-top">
                  <div
                    className="home-team-avatar"
                    style={{ backgroundColor: team.color }}
                  >
                    {team.initials}
                  </div>
                  <div className="home-team-badges">
                    {team.isRecruiting && (
                      <span className="home-team-badge is-recruiting">
                        Đang tuyển
                      </span>
                    )}
                    {team.featuredRank && (
                      <span className="home-team-badge is-top">
                        Top #{team.featuredRank}
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="home-team-name">{team.name}</h3>
                  <div className="home-team-area">📍 {team.area}</div>
                </div>

                <div className="home-team-meta">
                  <span>{team.members}</span>
                  <span>{team.need}</span>
                </div>

                <div className="home-team-footer">
                  <span className="home-team-record">{team.record}</span>
                  <button
                    type="button"
                    className="home-team-btn"
                    onClick={() => onAction(`Xem trang đội: ${team.name}`)}
                  >
                    {teamTab === "recruiting" ? "Xin vào đội" : "Xem đội"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
      {/* ===== SECTION BẢNG XẾP HẠNG TOP 5 ĐỘI ===== */}
      <section className="home-ranking-section" id="rankings">
        <div className="home-container">
          <div className="home-ranking-card">
            <div className="home-ranking-head">
              <div className="home-ranking-title-wrap">
                <div className="home-ranking-icon" aria-hidden="true">
                  <Trophy className="home-ranking-trophy" />
                </div>
                <div>
                  <h2 className="home-ranking-title">
                    BẢNG XẾP HẠNG TOP 5 ĐỘI — THÁNG 12/2026
                  </h2>
                  <p className="home-ranking-sub">
                    Tính tự động từ Team Match chính thức (lọc Tuần / Tháng /
                    Quý / Năm tại trang BXH)
                  </p>
                </div>
              </div>

              <button
                type="button"
                className="home-ranking-btn"
                onClick={() => onAction("Mở trang Bảng xếp hạng đầy đủ")}
              >
                Xem BXH đầy đủ →
              </button>
            </div>

            <div className="home-ranking-list">
              {TOP_RANKINGS.map((row) => (
                <div
                  key={row.name}
                  className="home-ranking-row"
                  onClick={() => onAction(`Xem trang đội: ${row.name}`)}
                >
                  <div className="home-ranking-left">
                    <span
                      className={`home-rank-badge ${row.rank <= 3 ? `is-rank-${row.rank}` : ""}`}
                    >
                      #{row.rank}
                    </span>
                    <span className="home-ranking-name">{row.name}</span>
                    <span className="home-ranking-city">{row.city}</span>
                  </div>

                  <div className="home-ranking-right">
                    <span className="home-ranking-record">{row.record}</span>
                    <span className="home-ranking-rate">{row.winRate}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
