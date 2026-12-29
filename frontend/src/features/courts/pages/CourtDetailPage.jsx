import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Compass,
  ExternalLink,
  Heart,
  Home,
  MapPin,
  Share2,
  Star,
  Sun,
  Users,
} from "lucide-react";
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";

import AppHeader from "../../../components/AppHeader";
import {
  ENV_LABELS,
  REGION_LABELS,
  STATUS_META,
  toMinutes,
} from "../../../utils/courtShared";
import { useAuthStore } from "../../auth/store/authStore.js";
import CourtBookingCard from "../components/CourtBookingCard";
import CourtGallery from "../components/CourtGallery";
import CourtReviewsSection from "../components/CourtReviewsSection";
import CourtTimeTimeline from "../components/CourtTimeTimeline";
import SimilarCourts from "../components/SimilarCourts";
import { useCourtDetail } from "../hooks/useCourtDetail";
import { useCourtReviews } from "../hooks/useCourtReviews";
import {
  buildGoogleMapsUrl,
  buildHourlySlots,
  DEFAULT_PLAYERS_BY_COURT_TYPE,
  formatFullAddress,
  isRangeBlocked,
} from "../utils/courtDetailHelpers";

import "../styles/court-shared.css";
import "./CourtDetailPage.css";

export default function CourtDetailPage() {
  const { id: courtId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const toastTimerRef = useRef(null);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const urlType = (searchParams.get("type") || "CASUAL").toUpperCase();
  const practiceId = searchParams.get("practiceId") || "";
  const matchRequestId = searchParams.get("matchRequestId") || "";
  const matchId = searchParams.get("matchId") || "";

  const {
    court,
    similarCourts,
    loading,
    error,
    selectedDate,
    setSelectedDate,
    bookedSlots,
    slotsLoading,
    slotsError,
    isSaved,
    wishlistBusy,
    toggleWishlist,
  } = useCourtDetail(courtId, { isAuthenticated });

  const reviewsState = useCourtReviews(courtId, { limit: 6 });

  const [selectedStartTime, setSelectedStartTime] = useState("");
  const [selectedEndTime, setSelectedEndTime] = useState("");
  const [bookingType, setBookingType] = useState(
    ["CASUAL", "PRACTICE", "MATCH"].includes(urlType) ? urlType : "CASUAL",
  );
  const [playerCountSelection, setPlayerCountSelection] = useState(null);
  const [descExpanded, setDescExpanded] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [courtId]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(""), 2600);
  };

  const defaultPlayerCount =
    DEFAULT_PLAYERS_BY_COURT_TYPE[court?.courtType] || 10;
  const playerCount =
    playerCountSelection &&
    court?.courtType &&
    playerCountSelection.courtType === court.courtType
      ? playerCountSelection.value
      : defaultPlayerCount;
  const handlePlayerCountChange = (value) => {
    setPlayerCountSelection({ courtType: court?.courtType, value });
  };

  const hourlySlots = useMemo(() => {
    if (!court) return [];
    return buildHourlySlots({
      openTime: court.operatingHours?.openTime || "06:00",
      closeTime: court.operatingHours?.closeTime || "22:00",
      dateKey: selectedDate,
      bookedSlots,
    });
  }, [court, selectedDate, bookedSlots]);

  const firstFreeSlot = hourlySlots.find((slot) => !slot.isDisabled);
  const selectedStartSlot = hourlySlots.find(
    (slot) => slot.startLabel === selectedStartTime && !slot.isDisabled,
  );
  const activeSlot = selectedStartSlot || firstFreeSlot;
  const startTime = activeSlot?.startLabel || "";
  const hasValidRange =
    selectedStartSlot &&
    toMinutes(selectedEndTime) > toMinutes(selectedStartTime) &&
    !isRangeBlocked(hourlySlots, selectedStartTime, selectedEndTime);
  const endTime = hasValidRange ? selectedEndTime : activeSlot?.endLabel || "";

  const handleStartTimeChange = (nextStart) => {
    setSelectedStartTime(nextStart);
    const slot = hourlySlots.find((s) => s.startLabel === nextStart);
    if (slot) setSelectedEndTime(slot.endLabel);
  };

  const handleEndTimeChange = (nextEnd) => {
    setSelectedStartTime(startTime);
    setSelectedEndTime(nextEnd);
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast("Đã copy đường dẫn sân!");
    } catch {
      showToast("Không copy được liên kết.");
    }
  };

  const handleToggleWishlist = async () => {
    if (!isAuthenticated) {
      navigate(
        `/log-in?redirect=${encodeURIComponent(location.pathname + location.search)}`,
      );
      return;
    }
    const res = await toggleWishlist();
    if (res.ok) {
      showToast(res.saved ? "Đã lưu sân vào yêu thích" : "Đã bỏ lưu sân");
    } else if (res.message) {
      showToast(res.message);
    }
  };

  const handleContinueCheckout = () => {
    const qs = new URLSearchParams({
      courtId: court._id,
      date: selectedDate,
      startTime,
      endTime,
      type: bookingType,
      playerCount: String(playerCount),
    });
    if (practiceId) qs.set("practiceId", practiceId);
    if (matchRequestId) qs.set("matchRequestId", matchRequestId);
    if (matchId) qs.set("matchId", matchId);

    const checkoutUrl = `/checkout?${qs.toString()}`;
    if (!isAuthenticated) {
      navigate(`/log-in?redirect=${encodeURIComponent(checkoutUrl)}`);
      return;
    }
    navigate(checkoutUrl);
  };

  if (loading) {
    return (
      <div className="cd-page-shell">
        <AppHeader />
        <main className="court-detail-page">
          <div className="cd-skel-line is-sm cd-shimmer" />
          <div className="cd-skel-line is-lg cd-shimmer" />
          <div className="cd-skel-gallery cd-shimmer" />
          <div className="cd-layout">
            <div className="cd-skel-block cd-shimmer" />
            <div className="cd-skel-card cd-shimmer" />
          </div>
        </main>
      </div>
    );
  }

  if (error || !court) {
    return (
      <div className="cd-page-shell">
        <AppHeader />
        <main className="court-detail-page">
          <div className="cd-state-box is-error">
            <AlertTriangle size={34} />
            <h2>Không tải được thông tin sân</h2>
            <p>{error || "Sân bóng không tồn tại hoặc đã bị gỡ."}</p>
            <Link to="/" className="cd-btn-outline">
              <ArrowLeft size={15} />
              <span>Về trang chủ</span>
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const statusMeta = STATUS_META[court.status] || STATUS_META.AVAILABLE;
  const fullAddress = formatFullAddress(court.address);
  const avgOverall = Number(court.ratingStats?.avgOverall || 0);
  const totalReviews = Number(court.ratingStats?.totalReviews || 0);
  const isIndoor = court.environment === "INDOOR";

  return (
    <div className="cd-page-shell">
      <AppHeader />

      <main className="court-detail-page">
        <nav className="cd-breadcrumb" aria-label="Đường dẫn">
          <Link to="/">Trang chủ</Link>
          <ChevronRight size={14} />
          <Link to="/courts">Sân bóng</Link>
          <ChevronRight size={14} />
          <span>{court.address?.province || REGION_LABELS[court.region]}</span>
          <ChevronRight size={14} />
          <span className="is-current">{court.name}</span>
        </nav>

        <header className="cd-header">
          <div className="cd-header__main">
            <h1 className="cd-header__title">{court.name}</h1>
            <div className="cd-header__meta">
              <a href="#court-reviews" className="cd-meta-rating">
                <Star size={15} className="cd-star-fill" />
                <strong>
                  {totalReviews > 0 ? avgOverall.toFixed(1) : "Mới"}
                </strong>
                <span className="cd-muted">({totalReviews} đánh giá)</span>
              </a>
              <span className="cd-dot">·</span>
              <span className="cd-meta-addr">
                <MapPin size={14} />
                <span>{fullAddress}</span>
              </span>
              <span className="cd-dot">·</span>
              <span className={`cd-status-badge ${statusMeta.cls}`}>
                <span className="cd-status-dot" />
                {statusMeta.label}
              </span>
            </div>
          </div>

          <div className="cd-header__actions">
            <button
              type="button"
              className="cd-action-btn"
              onClick={handleShare}
            >
              <Share2 size={15} />
              <span>Chia sẻ</span>
            </button>
            <button
              type="button"
              className={`cd-action-btn ${isSaved ? "is-saved" : ""}`}
              disabled={wishlistBusy}
              onClick={handleToggleWishlist}
            >
              <Heart size={15} className={isSaved ? "cd-heart-fill" : ""} />
              <span>{isSaved ? "Đã lưu" : "Lưu sân"}</span>
            </button>
          </div>
        </header>

        <CourtGallery images={court.images} courtName={court.name} />

        <div className="cd-layout">
          <div className="cd-layout__left">
            <div className="cd-spec-grid">
              <div className="cd-spec-card">
                <span className="cd-spec-card__icon">
                  {isIndoor ? <Home size={18} /> : <Sun size={18} />}
                </span>
                <div>
                  <span className="cd-spec-card__label">Môi trường</span>
                  <strong>
                    {ENV_LABELS[court.environment] || court.environment}
                  </strong>
                </div>
              </div>

              <div className="cd-spec-card">
                <span className="cd-spec-card__icon">
                  <Users size={18} />
                </span>
                <div>
                  <span className="cd-spec-card__label">Loại sân</span>
                  <strong>Sân {court.courtType}</strong>
                </div>
              </div>

              <div className="cd-spec-card">
                <span className="cd-spec-card__icon">
                  <Clock size={18} />
                </span>
                <div>
                  <span className="cd-spec-card__label">Giờ hoạt động</span>
                  <strong>
                    {court.operatingHours?.openTime || "06:00"} –{" "}
                    {court.operatingHours?.closeTime || "22:00"}
                  </strong>
                </div>
              </div>

              <div className="cd-spec-card">
                <span className="cd-spec-card__icon">
                  <Compass size={18} />
                </span>
                <div>
                  <span className="cd-spec-card__label">Khu vực</span>
                  <strong>{REGION_LABELS[court.region] || court.region}</strong>
                </div>
              </div>
            </div>

            <section className="cd-section">
              <h2 className="cd-section__title">Mô tả sân</h2>
              <p
                className={`cd-description ${descExpanded ? "" : "is-clamped"}`}
              >
                {court.description || "Chưa có mô tả chi tiết cho sân này."}
              </p>
              {court.description && court.description.length > 220 && (
                <button
                  type="button"
                  className="cd-link-btn"
                  onClick={() => setDescExpanded((v) => !v)}
                >
                  <span>{descExpanded ? "Thu gọn" : "Xem thêm"}</span>
                  {descExpanded ? (
                    <ChevronUp size={15} />
                  ) : (
                    <ChevronDown size={15} />
                  )}
                </button>
              )}
            </section>

            <CourtTimeTimeline
              slots={hourlySlots}
              selectedDate={selectedDate}
              loading={slotsLoading}
              error={slotsError}
              startTime={startTime}
              endTime={endTime}
              onSelectRange={(s, e) => {
                setSelectedStartTime(s);
                setSelectedEndTime(e);
              }}
            />

            <section className="cd-section">
              <h2 className="cd-section__title cd-title-icon">
                <MapPin size={19} />
                <span>Vị trí sân</span>
              </h2>
              <div className="cd-location-box">
                <div className="cd-location-box__left">
                  <span className="cd-location-pin">
                    <MapPin size={20} />
                  </span>
                  <div>
                    <div className="cd-location-box__title">{court.name}</div>
                    <p className="cd-location-box__addr">{fullAddress}</p>
                  </div>
                </div>

                <a
                  href={buildGoogleMapsUrl(court)}
                  target="_blank"
                  rel="noreferrer"
                  className="cd-btn-outline"
                >
                  <span>Mở Google Maps</span>
                  <ExternalLink size={14} />
                </a>
              </div>
            </section>

            <CourtReviewsSection
              ratingStats={reviewsState.ratingStats || court.ratingStats}
              items={reviewsState.items}
              mediaCount={reviewsState.mediaCount}
              filterMode={reviewsState.filterMode}
              onFilterModeChange={reviewsState.setFilterMode}
              loading={reviewsState.loading}
              loadingMore={reviewsState.loadingMore}
              hasMore={reviewsState.hasMore}
              onLoadMore={reviewsState.loadMore}
              error={reviewsState.error}
            />
          </div>

          <div className="cd-layout__right">
            <CourtBookingCard
              court={court}
              slots={hourlySlots}
              selectedDate={selectedDate}
              onDateChange={setSelectedDate}
              startTime={startTime}
              endTime={endTime}
              onStartTimeChange={handleStartTimeChange}
              onEndTimeChange={handleEndTimeChange}
              bookingType={bookingType}
              onBookingTypeChange={setBookingType}
              contextInfo={{ practiceId, matchRequestId, matchId }}
              playerCount={playerCount}
              onPlayerCountChange={handlePlayerCountChange}
              onContinue={handleContinueCheckout}
            />
          </div>
        </div>
      </main>

      <SimilarCourts courts={similarCourts} />

      {toast && (
        <div className="cd-toast" role="status">
          <Check size={16} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
