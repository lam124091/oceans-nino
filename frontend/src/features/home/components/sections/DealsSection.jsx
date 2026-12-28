import { useEffect, useState } from "react";
import { Flame } from "lucide-react";

import { FLASH_DEALS, HOT_DEALS } from "../../data/mockHomeData";

import "../../styles/HomeHighlights.css";

export default function DealsSection({ onAction }) {
  function formatCountdown(totalSeconds) {
    const h = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
    const m = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
    const s = String(totalSeconds % 60).padStart(2, "0");
    return `\u26a1 ${h}:${m}:${s}`;
  }

  const [secondsLeft, setSecondsLeft] = useState(4 * 3600 + 12 * 60 + 35);

  useEffect(() => {
    const countdownInterval = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 4 * 3600));
    }, 1000);
    return () => clearInterval(countdownInterval);
  }, []);

  return (
    <>
      {/* ===== SECTION 5-1: FLASH SALES ===== */}
      <section className="home-section" id="flash-sales">
        <div className="home-container">
          <div className="home-section-head">
            <div>
              <div className="home-section-title-row">
                <h2 className="home-section-title">Flash Sales</h2>
                <span className="home-countdown">
                  {formatCountdown(secondsLeft)}
                </span>
              </div>
              <p className="home-section-sub">
                Khung giờ giới hạn — đặt nhanh kẻo lỡ giá tốt
              </p>
            </div>
            <a
              href="#flash-sales"
              className="home-see-all"
              onClick={(e) => {
                e.preventDefault();
                onAction("Xem tất cả Flash Sales");
              }}
            >
              Xem tất cả →
            </a>
          </div>
          <div className="home-flash-grid">
            {FLASH_DEALS.map((d) => (
              <article key={d.name} className="home-flash-card">
                <div className="home-flash-img-wrap">
                  <img
                    className="home-flash-img"
                    src={d.img}
                    alt={d.name}
                    loading="lazy"
                  />
                  <div className="home-flash-img-overlay" />
                  <span className="home-flash-discount">{d.discount}</span>
                  <span className="home-flash-city">📍 {d.city}</span>
                  <h3 className="home-flash-name">{d.name}</h3>
                </div>
                <div className="home-flash-body">
                  <div className="home-flash-meta">🕒 {d.time}</div>
                  <div className="home-flash-meta">📅 {d.date}</div>
                  <div className="home-flash-footer">
                    <div>
                      <span className="home-flash-old-price">
                        {d.originalPrice}
                      </span>
                      <span className="home-flash-sale-price">
                        {d.salePrice}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="home-flash-btn"
                      onClick={() => onAction(`Đặt deal: ${d.name}`)}
                    >
                      Đặt
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
      {/* ===== SECTION 3-2: HOT DEALS ===== */}
      <section className="home-section" id="hot-deals">
        <div className="home-container">
          <div className="home-section-head">
            <div>
              <h2 className="home-section-title home-hot-title">
                Hot Deals
                <Flame className="home-hot-title-icon" aria-hidden="true" />
              </h2>
              <p className="home-section-sub">
                Khung giờ vàng &amp; sân bóng nổi bật nhất hôm nay
              </p>
            </div>
            <a
              href="#hot-deals"
              className="home-see-all"
              onClick={(e) => {
                e.preventDefault();
                onAction("Xem tất cả Hot Deals");
              }}
            >
              Xem tất cả →
            </a>
          </div>
          <div className="home-hot-grid">
            {HOT_DEALS.map((c) => (
              <article
                key={c.name}
                className="home-hot-card"
                onClick={() => onAction(`Mở Hot Deal: ${c.name}`)}
              >
                <img
                  className="home-hot-img"
                  src={c.img}
                  alt={c.name}
                  loading="lazy"
                />
                <div className="home-hot-overlay" />
                <div className="home-hot-top">
                  <span className="home-hot-pill">{c.tag}</span>
                  <span className="home-hot-fire" aria-hidden="true">
                    <Flame />
                  </span>
                </div>
                <div className="home-hot-bottom">
                  <div className="home-hot-info">
                    <h3 className="home-hot-name">{c.name}</h3>
                    <div className="home-hot-rating">★★★★★ {c.rating}</div>
                    <div className="home-hot-hours">🕒 {c.hours}</div>
                  </div>
                  <div className="home-hot-cta">
                    <span className="home-hot-price">{c.price}</span>
                    <button
                      type="button"
                      className="home-hot-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        onAction(`Đặt ngay: ${c.name}`);
                      }}
                    >
                      Đặt ngay
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
