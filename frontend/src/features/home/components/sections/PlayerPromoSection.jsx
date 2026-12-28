import { Basketball, CalendarDays, Flame, ShieldCheck } from "lucide-react";

import { PROMO_ITEMS } from "../../data/mockHomeData";

import "../../styles/HomeHighlights.css";

const PROMO_ICONS = {
  basketball: Basketball,
  shield: ShieldCheck,
  calendar: CalendarDays,
  flame: Flame,
};

export default function PlayerPromoSection({ onAction }) {
  return (
    <>
      {/* ===== THANH TÓM TẮT PLAYER (chỉ hiện khi đã đăng nhập) ===== */}
      <section className="home-player-bar-section">
        <div className="home-container">
          <div className="home-player-bar">
            <div className="home-pb-activity">
              <div className="home-pb-date">
                <strong>14</strong>
                <span>SEP</span>
              </div>
              <div>
                <div className="home-pb-eyebrow">Hoạt động sắp tới</div>
                <div className="home-pb-match">
                  Saigon Ballers vs Green Hoops · 19:30
                </div>
                <div className="home-pb-meta">
                  Sân Quận 1 ·{" "}
                  <button
                    type="button"
                    onClick={() => onAction("Mở chi tiết trận sắp tới")}
                  >
                    Chi tiết →
                  </button>
                </div>
              </div>
            </div>

            <span className="home-pb-divider" />

            <div className="home-pb-stats">
              <div className="home-pb-stat">
                <strong>24</strong>
                <span>trận đã chơi</span>
              </div>
              <div className="home-pb-stat">
                <strong>
                  4.8 <span className="home-pb-star">★</span>
                </strong>
                <span>Rating uy tín</span>
              </div>
              <div className="home-pb-stat">
                <strong>Saigon Ballers</strong>
                <span>Đội hiện tại</span>
              </div>
            </div>

            <span className="home-pb-divider" />

            <div className="home-pb-actions">
              <button
                type="button"
                className="home-pb-btn-outline"
                onClick={() => onAction("Mở lịch của tôi")}
              >
                Lịch của tôi (2)
              </button>
              <button
                type="button"
                className="home-pb-btn-primary"
                onClick={() => onAction("Vào trang đội Saigon Ballers")}
              >
                Vào đội →
              </button>
            </div>
          </div>
        </div>
      </section>
      {/* ===== DẢI 4 BANNER ƯU ĐÃI ===== */}
      <section className="home-promo-section">
        <div className="home-container">
          <div className="home-promo-grid">
            {PROMO_ITEMS.map((promo) => {
              const PromoIcon = PROMO_ICONS[promo.icon];
              return (
                <div
                  key={promo.title}
                  className={`home-promo-card ${promo.theme}`}
                  onClick={() => onAction(promo.toast)}
                >
                  <div
                    className={`home-promo-pop is-${promo.icon}`}
                    aria-hidden="true"
                  >
                    <PromoIcon className="home-promo-icon" />
                  </div>
                  <div className="home-promo-title">{promo.title}</div>
                  <div className="home-promo-sub">{promo.sub}</div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
