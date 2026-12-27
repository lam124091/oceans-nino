import { useEffect, useState } from "react";

import { HERO_SLIDES } from "../../data/mockHomeData";

import "../../styles/HeroSearch.css";

export default function HeroSearchSection({ onAction }) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [searchDate, setSearchDate] = useState("2026-12-26");
  const [searchLocation, setSearchLocation] = useState("To\u00e0n qu\u1ed1c");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const slideInterval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6000);
    return () => clearInterval(slideInterval);
  }, []);

  const handleSearch = (event) => {
    event.preventDefault();
    onAction("\u0110ang t\u00ecm s\u00e2n b\u00f3ng ph\u00f9 h\u1ee3p...");
  };

  // ===== THANH SEARCH (TRÊN BANNER) + HERO BANNER =====
  return (
    <section className="home-hero-section">
      <div className="home-container">
        <div className="home-search-wrap">
          <form className="home-search-bar" onSubmit={handleSearch}>
            <label className="home-search-field home-search-date">
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#0284c7"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              <input
                type="date"
                value={searchDate}
                onChange={(e) => setSearchDate(e.target.value)}
                aria-label="Chọn ngày"
              />
            </label>

            <label className="home-search-field home-search-location">
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#0284c7"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <select
                value={searchLocation}
                onChange={(e) => setSearchLocation(e.target.value)}
                aria-label="Chọn khu vực"
              >
                <option value="Toàn quốc">Toàn quốc</option>
                <option value="TP.HCM">TP.HCM</option>
                <option value="Hà Nội">Hà Nội</option>
                <option value="Đà Nẵng">Đà Nẵng</option>
              </select>
              <svg
                className="home-search-chevron"
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#334155"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </label>

            <label className="home-search-field home-search-query">
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#94a3b8"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm sân bóng, đội bóng, cầu thủ..."
              />
            </label>

            <button type="submit" className="home-search-btn">
              Tìm kiếm
            </button>
          </form>
        </div>

        <div className="home-hero">
          {HERO_SLIDES.map((slide, idx) => (
            <div
              key={slide.tag}
              className={`home-hero-slide ${idx === currentSlide ? "is-active" : ""}`}
            >
              <img className="home-hero-bg" src={slide.img} alt={slide.alt} />
              <div className="home-hero-overlay" />
              <div className="home-hero-deco" />
              <div className="home-hero-content">
                <span className="home-hero-tag">{slide.tag}</span>
                <h1 className="home-hero-title">{slide.title}</h1>
                <p className="home-hero-sub">{slide.sub}</p>
              </div>
            </div>
          ))}

          <div className="home-hero-dots" aria-label="Chuyển slide banner">
            {HERO_SLIDES.map((slide, idx) => (
              <button
                key={slide.tag}
                type="button"
                className={`home-hero-dot ${idx === currentSlide ? "is-active" : ""}`}
                onClick={() => setCurrentSlide(idx)}
                aria-label={`Slide ${idx + 1}`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
