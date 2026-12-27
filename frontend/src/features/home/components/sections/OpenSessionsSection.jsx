import { useState } from "react";

import { OPEN_MATCH_REQUESTS, OPEN_PRACTICES } from "../../data/mockHomeData";

import "../../styles/Teams.css";

export default function OpenSessionsSection({ onAction }) {
  const [openTab, setOpenTab] = useState("practice");

  // ===== SECTION BUỔI TẬP & KÈO ĐANG MỞ =====
  return (
    <section className="home-section" id="open-sessions">
      <div className="home-container">
        <div className="home-section-head">
          <div>
            <h2 className="home-section-title">Buổi tập &amp; Kèo đang mở</h2>
            <p className="home-section-sub">
              {openTab === "practice"
                ? "Các buổi tập công khai còn slot — bấm để giữ chỗ ngay"
                : "Các kèo giao hữu công khai đang tìm đội đối thủ"}
            </p>
          </div>

          <div className="home-teams-controls">
            <div
              className="home-tabs"
              role="tablist"
              aria-label="Loại kèo đang mở"
            >
              <button
                type="button"
                role="tab"
                aria-selected={openTab === "practice"}
                className={`home-tab-btn ${openTab === "practice" ? "is-active" : ""}`}
                onClick={() => setOpenTab("practice")}
              >
                Buổi tập mở
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={openTab === "match"}
                className={`home-tab-btn ${openTab === "match" ? "is-active" : ""}`}
                onClick={() => setOpenTab("match")}
              >
                Kèo tìm đối
              </button>
            </div>

            <a
              href="#open-sessions"
              className="home-see-all"
              onClick={(e) => {
                e.preventDefault();
                onAction(
                  openTab === "practice"
                    ? "Mở trang tất cả buổi tập (/practices)"
                    : "Mở trang tất cả kèo tìm đối (/match-requests)",
                );
              }}
            >
              Xem tất cả →
            </a>
          </div>
        </div>

        <div className="home-open-list">
          {openTab === "practice"
            ? OPEN_PRACTICES.map((item) => {
                const pct = Math.min(
                  100,
                  Math.round((item.current / item.max) * 100),
                );
                return (
                  <article key={item.id} className="home-open-row">
                    <div className="home-open-time-box">
                      <span className="home-open-date">{item.date}</span>
                      <span className="home-open-hours">{item.time}</span>
                    </div>

                    <div className="home-open-main">
                      <div className="home-open-tags">
                        <span className="home-open-tag">{item.team}</span>
                        <span className="home-open-tag is-level">
                          {item.level}
                        </span>
                      </div>
                      <h3 className="home-open-title">{item.title}</h3>
                      <div className="home-open-loc">📍 {item.location}</div>
                    </div>

                    <div className="home-open-slot">
                      <div className="home-open-slot-text">
                        <span>Đã tham gia</span>
                        <span>
                          {item.current}/{item.max}
                        </span>
                      </div>
                      <div className="home-open-bar">
                        <div
                          className="home-open-bar-fill"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      className="home-open-btn"
                      onClick={() =>
                        onAction(`Mở chi tiết buổi tập: ${item.title}`)
                      }
                    >
                      Tham gia tập
                    </button>
                  </article>
                );
              })
            : OPEN_MATCH_REQUESTS.map((item) => (
                <article key={item.id} className="home-open-row">
                  <div className="home-open-time-box">
                    <span className="home-open-date">{item.date}</span>
                    <span className="home-open-hours">{item.time}</span>
                  </div>

                  <div className="home-open-main">
                    <div className="home-open-tags">
                      <span className="home-open-tag">{item.format}</span>
                      <span className="home-open-tag">{item.team}</span>
                      <span className="home-open-tag is-level">
                        {item.level}
                      </span>
                    </div>
                    <h3 className="home-open-title">{item.title}</h3>
                    <div className="home-open-loc">📍 {item.location}</div>
                  </div>

                  <div className="home-open-match-meta">
                    {item.registeredCount} đội đang đăng ký
                  </div>

                  <button
                    type="button"
                    className="home-open-btn"
                    onClick={() =>
                      onAction(`Mở chi tiết kèo đấu: ${item.title}`)
                    }
                  >
                    Đăng ký đấu
                  </button>
                </article>
              ))}
        </div>
      </div>
    </section>
  );
}
