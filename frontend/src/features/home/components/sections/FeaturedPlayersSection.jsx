import { FEATURED_PLAYERS } from "../../data/mockHomeData";

import "../../styles/Community.css";

export default function FeaturedPlayersSection({ onAction }) {
  // ===== SECTION CẦU THỦ NỔI BẬT =====
  return (
    <section className="home-section" id="players">
      <div className="home-container">
        <div className="home-section-head">
          <div>
            <h2 className="home-section-title">Cầu thủ nổi bật</h2>
            <p className="home-section-sub">
              Điểm uy tín cao và hoạt động tích cực nhất cộng đồng
            </p>
          </div>
          <a
            href="#players"
            className="home-see-all"
            onClick={(e) => {
              e.preventDefault();
              onAction("Xem tất cả cầu thủ");
            }}
          >
            Xem tất cả →
          </a>
        </div>

        <div className="home-players-grid">
          {FEATURED_PLAYERS.map((player) => (
            <article key={player.name} className="home-player-card">
              <div
                className="home-player-avatar"
                style={{ backgroundColor: player.color }}
              >
                {player.initials}
                <span className="home-player-rating">
                  {player.rating} <span>★</span>
                </span>
              </div>

              <h3 className="home-player-name">{player.name}</h3>
              <div className="home-player-pos">{player.position}</div>

              <div className="home-player-stats">
                <span className="home-player-team">{player.team}</span>
                <span className="home-player-matches">
                  {player.matches} trận đã chơi
                </span>
              </div>

              <button
                type="button"
                className="home-player-btn"
                onClick={() => onAction(`Xem hồ sơ: ${player.name}`)}
              >
                Xem hồ sơ →
              </button>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
