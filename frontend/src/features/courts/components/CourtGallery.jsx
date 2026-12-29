import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Images, X } from "lucide-react";

import {
  FALLBACK_COURT_IMAGE,
  normalizeCourtImages,
} from "../utils/courtDetailHelpers";

import "../styles/court-gallery.css";

export default function CourtGallery({
  images = [],
  courtName = "Sân bóng rổ",
}) {
  const normalized = normalizeCourtImages(images);
  const displayImages =
    normalized.length > 0 ? normalized : [FALLBACK_COURT_IMAGE];
  const [lightboxIndex, setLightboxIndex] = useState(null);

  const count = displayImages.length;
  const visible = displayImages.slice(0, 5);

  const gridClass =
    count === 1
      ? "is-single"
      : count === 2
        ? "is-double"
        : count === 3
          ? "is-triple"
          : count === 4
            ? "is-quad"
            : "is-bento";

  const closeLightbox = useCallback(() => setLightboxIndex(null), []);
  const showPrev = useCallback(
    () => setLightboxIndex((i) => (i - 1 + count) % count),
    [count],
  );
  const showNext = useCallback(
    () => setLightboxIndex((i) => (i + 1) % count),
    [count],
  );

  useEffect(() => {
    if (lightboxIndex === null) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e) => {
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowLeft" && count > 1) showPrev();
      else if (e.key === "ArrowRight" && count > 1) showNext();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lightboxIndex, count, closeLightbox, showPrev, showNext]);

  const handleImgError = (e) => {
    if (e.currentTarget.src !== FALLBACK_COURT_IMAGE) {
      e.currentTarget.src = FALLBACK_COURT_IMAGE;
    }
  };

  return (
    <>
      <div className={`cd-gallery ${gridClass}`}>
        {visible.map((url, idx) => (
          <button
            key={`${url}-${idx}`}
            type="button"
            className={`cd-gallery__item ${idx === 0 ? "is-main" : ""}`}
            onClick={() => setLightboxIndex(idx)}
            aria-label={`Xem ảnh ${idx + 1} của ${courtName}`}
          >
            <img
              src={url}
              alt={`${courtName} - ảnh ${idx + 1}`}
              onError={handleImgError}
            />
            <span className="cd-gallery__hover-mask" />
          </button>
        ))}

        <button
          type="button"
          className="cd-gallery__all-btn"
          onClick={() => setLightboxIndex(0)}
        >
          <Images size={15} />
          <span>{count > 1 ? `Xem tất cả ${count} ảnh` : "Phóng to ảnh"}</span>
        </button>
      </div>

      {lightboxIndex !== null && (
        <div
          className="cd-lightbox"
          onClick={closeLightbox}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="cd-lightbox__topbar"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="cd-lightbox__counter">
              {lightboxIndex + 1} / {count}
            </span>
            <button
              type="button"
              className="cd-lightbox__close"
              onClick={closeLightbox}
              aria-label="Đóng"
            >
              <X size={20} />
            </button>
          </div>

          <div
            className="cd-lightbox__stage"
            onClick={(e) => e.stopPropagation()}
          >
            {count > 1 && (
              <button
                type="button"
                className="cd-lightbox__nav is-prev"
                onClick={showPrev}
                aria-label="Ảnh trước"
              >
                <ChevronLeft size={24} />
              </button>
            )}

            <img
              src={displayImages[lightboxIndex]}
              alt={`${courtName} - ảnh ${lightboxIndex + 1}`}
              className="cd-lightbox__img"
              onError={handleImgError}
            />

            {count > 1 && (
              <button
                type="button"
                className="cd-lightbox__nav is-next"
                onClick={showNext}
                aria-label="Ảnh sau"
              >
                <ChevronRight size={24} />
              </button>
            )}
          </div>

          {count > 1 && (
            <div
              className="cd-lightbox__thumbs"
              onClick={(e) => e.stopPropagation()}
            >
              {displayImages.map((url, idx) => (
                <button
                  key={`thumb-${url}-${idx}`}
                  type="button"
                  className={`cd-lightbox__thumb ${idx === lightboxIndex ? "is-active" : ""}`}
                  onClick={() => setLightboxIndex(idx)}
                >
                  <img src={url} alt="" onError={handleImgError} />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
