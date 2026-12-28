import { FEATURED_COURTS, REGIONS } from "../../data/mockHomeData";

import "../../styles/CourtDiscovery.css";

export default function CourtDiscoverySection({ onAction }) {
  return (
    <>
      {/* ===== SECTION 4-2: SÂN BÓNG NỔI BẬT ===== */}
      <section
        className="home-section home-featured-section"
        id="featured"
      >
        <div className="home-container">
          <div className="home-section-head">
            <div>
              <h2 className="home-section-title">Sân bóng nổi bật</h2>
              <p className="home-section-sub">
                Các sân có lượt đặt và đánh giá ổn định từ cộng đồng
              </p>
            </div>
            <a
              href="#featured"
              className="home-see-all"
              onClick={(e) => {
                e.preventDefault();
                onAction("Xem toàn bộ danh sách sân");
              }}
            >
              Xem tất cả →
            </a>
          </div>
          <div className="home-featured-grid">
            {FEATURED_COURTS.map((c) => (
              <article key={c.name} className="home-court-card">
                <div className="home-court-img-wrap">
                  <img
                    className="home-court-img"
                    src={c.img}
                    alt={c.name}
                    loading="lazy"
                  />
                  <span className="home-court-tag">{c.tag}</span>
                  <span className="home-court-star">★ {c.star}</span>
                </div>
                <div className="home-court-body">
                  <h3 className="home-court-name">{c.name}</h3>
                  <div className="home-court-loc">📍 {c.loc}</div>
                  <div className="home-court-footer">
                    <div className="home-court-price">
                      {c.price}
                      <span>/giờ</span>
                    </div>
                    <button
                      type="button"
                      className="home-court-btn"
                      onClick={() => onAction(`Xem chi tiết sân: ${c.name}`)}
                    >
                      Xem sân
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
      {/* ===== SECTION BTN: BẮC – TRUNG – NAM ===== */}
      <section className="home-btn-section" id="regions">
        <img
          className="home-btn-bg"
          src="https://images.unsplash.com/photo-1515523110800-9415d13b84a8?auto=format&fit=crop&w=1800&q=80"
          alt="Nền sân bóng rổ đen trắng"
        />
        <div className="home-btn-overlay" />
        <div className="home-btn-inner">
          <div className="home-btn-intro">
            <h2>Các sân bóng rổ tại Việt Nam. Khám phá ngay!</h2>
            <p>
              Lọc nhanh sân theo vùng miền để xem lịch trống và giá thuê tốt
              nhất gần bạn.
            </p>
          </div>

          {REGIONS.map((region) => (
            <div
              key={region.name}
              className="home-region-card"
              onClick={() => onAction(region.toast)}
            >
              <div className="home-region-img-wrap">
                <img
                  className="home-region-img"
                  src={region.img}
                  alt={region.alt}
                />
              </div>
              <div className="home-region-body">
                <h3 className="home-region-name">{region.name}</h3>
                <p className="home-region-count">{region.count}</p>
                <div className="home-region-action-slot">
                  <span className="home-region-action">Khám phá</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
