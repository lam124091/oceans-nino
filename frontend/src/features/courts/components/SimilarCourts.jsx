import { ChevronRight, MapPin, Star } from "lucide-react";
import { Link } from "react-router-dom";

import { ENV_LABELS, formatVnd } from "../../../utils/courtShared";
import {
  FALLBACK_COURT_IMAGE,
  normalizeCourtImages,
} from "../utils/courtDetailHelpers";

import "../styles/court-similar.css";

export default function SimilarCourts({ courts = [] }) {
  if (!courts.length) return null;

  return (
    <section className="cd-similar-band">
      <div className="cd-similar-inner">
        <div className="cd-similar__head">
          <div>
            <h2 className="cd-section__title">Sân tương tự gần khu vực này</h2>
            <p className="cd-section__sub">
              Gợi ý các sân đang mở khác nếu khung giờ đẹp tại đây đã kín.
            </p>
          </div>
          <Link to="/courts" className="cd-similar__more">
            <span>Xem tất cả sân</span>
            <ChevronRight size={16} />
          </Link>
        </div>

        <div className="cd-similar__grid">
          {courts.map((item) => {
            const thumb =
              normalizeCourtImages(item.images)[0] || FALLBACK_COURT_IMAGE;
            const rating = Number(item.ratingStats?.avgOverall || 0);
            const total = Number(item.ratingStats?.totalReviews || 0);

            return (
              <Link
                key={item._id}
                to={`/courts/${item._id}`}
                className="cd-similar-card"
              >
                <div className="cd-similar-card__img-wrap">
                  <img
                    src={thumb}
                    alt={item.name}
                    onError={(e) => {
                      if (e.currentTarget.src !== FALLBACK_COURT_IMAGE) {
                        e.currentTarget.src = FALLBACK_COURT_IMAGE;
                      }
                    }}
                  />
                  <span className="cd-similar-card__type-badge">
                    {item.courtType}
                  </span>
                </div>

                <div className="cd-similar-card__body">
                  <h3 className="cd-similar-card__name">{item.name}</h3>

                  <div className="cd-similar-card__loc">
                    <MapPin size={13} />
                    <span>{item.address?.city || item.address?.province}</span>
                  </div>

                  <div className="cd-similar-card__foot">
                    <div className="cd-similar-card__price">
                      <strong>{formatVnd(item.pricePerHour)}</strong>
                      <span>/ giờ</span>
                    </div>
                    <span className="cd-similar-card__rating">
                      <Star size={13} className="cd-star-fill" />
                      {total > 0 ? rating.toFixed(1) : "Mới"}
                    </span>
                  </div>

                  <div className="cd-similar-card__tags">
                    <span>
                      {ENV_LABELS[item.environment] || item.environment}
                    </span>
                    {total > 0 && <span>{total} đánh giá</span>}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
