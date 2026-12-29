import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  MessageSquare,
  Play,
  Star,
  X,
} from "lucide-react";

import { formatDateVi, isVideoMedia } from "../utils/courtDetailHelpers";

import "../styles/court-reviews.css";

const CRITERIA_LABELS = [
  { key: "avgFacility", label: "Cơ sở vật chất" },
  { key: "avgCleanliness", label: "Vệ sinh" },
  { key: "avgService", label: "Thái độ phục vụ" },
];

const getReviewerMeta = (review) => {
  const name =
    review?.playerId?.userId?.fullName ||
    review?.reviewer?.name ||
    review?.author?.name ||
    review?.user?.fullName ||
    review?.playerName ||
    "Người chơi";
  const avatar =
    review?.playerId?.userId?.avatar ||
    review?.reviewer?.avatar ||
    review?.author?.avatar ||
    review?.user?.avatar ||
    review?.playerAvatar ||
    "";
  return { name, avatar };
};

const getMediaUrl = (media) =>
  typeof media === "string" ? media : media?.url || "";

const renderStars = (score = 0, size = 14) => {
  const rounded = Math.round(Number(score || 0));
  return (
    <span className="cd-stars-row" aria-label={`${score} trên 5 sao`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={size}
          className={n <= rounded ? "cd-star-fill" : "cd-star-empty"}
        />
      ))}
    </span>
  );
};

export default function CourtReviewsSection({
  ratingStats,
  items = [],
  mediaCount = 0,
  filterMode = "ALL",
  onFilterModeChange,
  loading = false,
  loadingMore = false,
  hasMore = false,
  onLoadMore,
  error = "",
}) {
  const [viewer, setViewer] = useState(null); // { list: [], index: 0 }

  const avgOverall = Number(ratingStats?.avgOverall || 0);
  const totalReviews = Number(ratingStats?.totalReviews || 0);

  useEffect(() => {
    if (!viewer) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e) => {
      if (e.key === "Escape") setViewer(null);
      else if (e.key === "ArrowLeft" && viewer.list.length > 1) {
        setViewer((v) => ({
          ...v,
          index: (v.index - 1 + v.list.length) % v.list.length,
        }));
      } else if (e.key === "ArrowRight" && viewer.list.length > 1) {
        setViewer((v) => ({
          ...v,
          index: (v.index + 1) % v.list.length,
        }));
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [viewer]);

  const activeMedia = viewer ? viewer.list[viewer.index] : null;

  return (
    <section id="court-reviews" className="cd-section cd-reviews">
      <div className="cd-section__head">
        <h2 className="cd-section__title cd-title-icon">
          <MessageSquare size={19} />
          <span>Đánh giá & Nhận xét</span>
          <span className="cd-count-pill">{totalReviews}</span>
        </h2>

        <div className="cd-review-filters">
          <button
            type="button"
            className={`cd-chip-btn ${filterMode === "ALL" ? "is-active" : ""}`}
            onClick={() => onFilterModeChange("ALL")}
          >
            Mới nhất
          </button>
          <button
            type="button"
            className={`cd-chip-btn ${filterMode === "MEDIA" ? "is-active" : ""}`}
            onClick={() => onFilterModeChange("MEDIA")}
          >
            <ImageIcon size={13} />
            <span>Có ảnh/video{mediaCount > 0 ? ` (${mediaCount})` : ""}</span>
          </button>
        </div>
      </div>

      <div className="cd-rating-box">
        <div className="cd-rating-box__score">
          <div className="cd-rating-box__big">
            {totalReviews > 0 ? avgOverall.toFixed(1) : "—"}
          </div>
          {renderStars(avgOverall, 15)}
          <span className="cd-rating-box__total">
            {totalReviews > 0 ? `${totalReviews} lượt đánh giá` : "Chưa có sao"}
          </span>
        </div>

        <div className="cd-rating-box__bars">
          {CRITERIA_LABELS.map(({ key, label }) => {
            const val = Number(ratingStats?.[key] || 0);
            const pct = Math.max(0, Math.min(100, (val / 5) * 100));
            return (
              <div key={key} className="cd-bar-row">
                <span className="cd-bar-row__label">{label}</span>
                <div className="cd-bar-row__track">
                  <div
                    className="cd-bar-row__fill"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <strong className="cd-bar-row__val">
                  {totalReviews > 0 ? val.toFixed(1) : "—"}
                </strong>
              </div>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="cd-review-list">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="cd-review-skeleton cd-shimmer" />
          ))}
        </div>
      ) : error ? (
        <div className="cd-empty-reviews is-error">{error}</div>
      ) : items.length === 0 ? (
        <div className="cd-empty-reviews">
          <MessageSquare size={22} />
          <p>
            {filterMode === "MEDIA"
              ? "Chưa có đánh giá nào kèm hình ảnh hoặc video ở các lượt đã tải."
              : "Sân chưa có đánh giá. Sau khi hoàn tất buổi chơi, bạn có thể đánh giá trong mục Lịch sử đặt sân."}
          </p>
        </div>
      ) : (
        <div className="cd-review-list">
          {items.map((rev) => {
            const { name, avatar } = getReviewerMeta(rev);
            const initial = String(name).trim().charAt(0).toUpperCase() || "P";
            const overall = Number(
              rev.overallRating ?? rev.rating ?? rev.score ?? 0,
            );
            const mediaList = Array.isArray(rev.media)
              ? rev.media.filter((m) => getMediaUrl(m))
              : [];

            return (
              <article key={rev._id} className="cd-review-card">
                <div className="cd-review-card__head">
                  <div className="cd-reviewer">
                    {avatar ? (
                      <img
                        src={avatar}
                        alt={name}
                        className="cd-reviewer__avatar"
                      />
                    ) : (
                      <div className="cd-reviewer__avatar is-fallback">
                        {initial}
                      </div>
                    )}
                    <div>
                      <div className="cd-reviewer__name">{name}</div>
                      <div className="cd-reviewer__date">
                        {formatDateVi(rev.createdAt)}
                      </div>
                    </div>
                  </div>
                  <div className="cd-review-card__score">
                    {renderStars(overall, 13)}
                    <strong>{overall > 0 ? overall.toFixed(1) : ""}</strong>
                  </div>
                </div>

                {rev.comment && (
                  <p className="cd-review-card__comment">{rev.comment}</p>
                )}

                {mediaList.length > 0 && (
                  <div className="cd-review-card__media">
                    {mediaList.map((m, idx) => {
                      const url = getMediaUrl(m);
                      const isVid = isVideoMedia(m);
                      return (
                        <button
                          key={`${rev._id}-media-${idx}`}
                          type="button"
                          className="cd-media-thumb"
                          onClick={() =>
                            setViewer({ list: mediaList, index: idx })
                          }
                          aria-label={isVid ? "Xem video" : "Xem ảnh đánh giá"}
                        >
                          {isVid ? (
                            <div className="cd-media-video">
                              <video src={url} muted preload="metadata" />
                              <span className="cd-media-play">
                                <Play size={14} />
                              </span>
                            </div>
                          ) : (
                            <img src={url} alt={`Ảnh đánh giá ${idx + 1}`} />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {hasMore && !loading && (
        <div className="cd-review-more">
          <button
            type="button"
            className="cd-btn-outline"
            disabled={loadingMore}
            onClick={onLoadMore}
          >
            {loadingMore ? "Đang tải thêm..." : "Xem thêm đánh giá"}
          </button>
        </div>
      )}

      {viewer && activeMedia && (
        <div
          className="cd-lightbox"
          onClick={() => setViewer(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="cd-lightbox__topbar"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="cd-lightbox__counter">
              {viewer.index + 1} / {viewer.list.length}
            </span>
            <button
              type="button"
              className="cd-lightbox__close"
              onClick={() => setViewer(null)}
              aria-label="Đóng"
            >
              <X size={20} />
            </button>
          </div>

          <div
            className="cd-lightbox__stage"
            onClick={(e) => e.stopPropagation()}
          >
            {viewer.list.length > 1 && (
              <button
                type="button"
                className="cd-lightbox__nav is-prev"
                onClick={() =>
                  setViewer((v) => ({
                    ...v,
                    index: (v.index - 1 + v.list.length) % v.list.length,
                  }))
                }
              >
                <ChevronLeft size={24} />
              </button>
            )}

            {isVideoMedia(activeMedia) ? (
              <video
                src={getMediaUrl(activeMedia)}
                controls
                autoPlay
                className="cd-lightbox__img"
              />
            ) : (
              <img
                src={getMediaUrl(activeMedia)}
                alt="Ảnh đánh giá phóng to"
                className="cd-lightbox__img"
              />
            )}

            {viewer.list.length > 1 && (
              <button
                type="button"
                className="cd-lightbox__nav is-next"
                onClick={() =>
                  setViewer((v) => ({
                    ...v,
                    index: (v.index + 1) % v.list.length,
                  }))
                }
              >
                <ChevronRight size={24} />
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
