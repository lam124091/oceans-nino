import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { bookingApi } from "../api/bookingApi";
import BookingCard from "../components/BookingCard";
import BookingDetailModal from "../components/BookingDetailModal";
import CancelBookingModal from "../components/CancelBookingModal";
import CourtReviewModal from "../components/CourtReviewModal";
import PayRemainingModal from "../components/PayRemainingModal";
import { ONLINE_METHODS, STATUS_TABS } from "../utils/myBookingsHelpers";

import "./MyBookingsPage.css";
import "../styles/booking-card.css";
import "../styles/booking-modals.css";

const EMPTY_REVIEW = { facility: 5, cleanliness: 5, service: 5, comment: "" };

export default function MyBookingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const statusFilter = searchParams.get("status") || "";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const [refreshTick, setRefreshTick] = useState(0);
  const fetchKey = `${statusFilter}|${page}|${refreshTick}`;

  const [listState, setListState] = useState({
    key: "",
    items: [],
    pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
  });

  const loading = listState.key !== fetchKey;
  const bookings = listState.items;
  const pagination = listState.pagination;

  const [toast, setToast] = useState(null);
  const [reviewedIds, setReviewedIds] = useState(() => new Set());
  const [copiedId, setCopiedId] = useState(null);
  const toastTimerRef = useRef(null);

  const [detailModal, setDetailModal] = useState(null);
  const [payTarget, setPayTarget] = useState(null);
  const [payMethod, setPayMethod] = useState("VNPAY");
  const [payLoading, setPayLoading] = useState(false);

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelLoading, setCancelLoading] = useState(false);

  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewForm, setReviewForm] = useState(EMPTY_REVIEW);
  const [reviewLoading, setReviewLoading] = useState(false);

  const showToast = useCallback((type, text) => {
    setToast({ type, text });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 4000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const fetchBookings = useCallback(() => {
    setRefreshTick((n) => n + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const params = { page, limit: 10 };
    if (statusFilter) params.status = statusFilter;

    bookingApi
      .getMyBookings(params)
      .then((res) => {
        if (cancelled) return;
        setListState({
          key: fetchKey,
          items: res.items || [],
          pagination: res.pagination || {
            page,
            limit: 10,
            total: 0,
            totalPages: 1,
          },
        });
      })
      .catch((err) => {
        if (cancelled) return;
        setListState((prev) => ({ ...prev, key: fetchKey }));
        showToast(
          "error",
          err?.message || "Không tải được danh sách đơn đặt sân",
        );
      });

    return () => {
      cancelled = true;
    };
  }, [fetchKey, page, statusFilter, showToast]);

  const updateParams = (nextStatus, nextPage) => {
    const next = new URLSearchParams();
    if (nextStatus) next.set("status", nextStatus);
    next.set("page", String(nextPage));
    setSearchParams(next);
  };

  const handleCopyId = async (id) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Bỏ qua nếu trình duyệt chặn clipboard
    }
  };

  const openDetailModal = async (bookingId) => {
    setDetailModal({ loading: true, booking: null, payments: [] });
    try {
      const res = await bookingApi.getBookingById(bookingId);
      setDetailModal({
        loading: false,
        booking: res.booking,
        payments: res.payments || [],
      });
    } catch (err) {
      setDetailModal(null);
      showToast("error", err?.message || "Không tải được chi tiết đơn đặt sân");
    }
  };

  const handleConfirmPay = async () => {
    if (!payTarget) return;
    setPayLoading(true);
    try {
      const res = await bookingApi.payRemainingBalance(
        payTarget.booking._id,
        payMethod,
      );
      showToast(
        "success",
        res?.message || "Thanh toán 70% còn lại thành công!",
      );
      setPayTarget(null);
      fetchBookings();
    } catch (err) {
      showToast(
        "error",
        err?.message || "Thanh toán thất bại, vui lòng thử lại",
      );
    } finally {
      setPayLoading(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelLoading(true);
    try {
      await bookingApi.cancelMyBooking(cancelTarget.booking._id, cancelReason);
      showToast("success", "Đã hủy đơn đặt sân thành công.");
      setCancelTarget(null);
      setCancelReason("");
      fetchBookings();
    } catch (err) {
      showToast("error", err?.message || "Không thể hủy đơn đặt sân này");
    } finally {
      setCancelLoading(false);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewTarget) return;
    setReviewLoading(true);
    try {
      await bookingApi.createCourtReview({
        bookingId: reviewTarget._id,
        facility: Number(reviewForm.facility),
        cleanliness: Number(reviewForm.cleanliness),
        service: Number(reviewForm.service),
        comment: reviewForm.comment.trim(),
        media: [],
      });
      setReviewedIds((prev) => new Set(prev).add(reviewTarget._id));
      showToast("success", "Cảm ơn bạn! Đánh giá sân đã được ghi nhận.");
      setReviewTarget(null);
      setReviewForm(EMPTY_REVIEW);
    } catch (err) {
      if (err?.status === 409) {
        setReviewedIds((prev) => new Set(prev).add(reviewTarget._id));
        setReviewTarget(null);
        showToast("error", "Đơn đặt sân này đã được bạn đánh giá trước đó.");
      } else {
        showToast("error", err?.message || "Gửi đánh giá thất bại");
      }
    } finally {
      setReviewLoading(false);
    }
  };

  return (
    <div className="mb-page-shell">
      <div className="mb-main">
        <div className="mb-header">
          <div>
            <h1 className="mb-header__title">Lịch sử đặt sân</h1>
            <p className="mb-header__sub">
              Theo dõi trạng thái đơn, thanh toán nốt 70%, hủy đơn và đánh giá
              sân sau khi chơi xong.
            </p>
          </div>
          <Link to="/courts" className="mb-btn mb-btn-primary">
            + Đặt sân mới
          </Link>
        </div>

        <div className="mb-tabs">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.key || "ALL"}
              type="button"
              onClick={() => updateParams(tab.key, 1)}
              className={`mb-tab ${statusFilter === tab.key ? "is-active" : ""}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="mb-list">
            {[1, 2, 3].map((i) => (
              <div key={i} className="mb-skel-card" />
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <div className="mb-empty">
            <p className="mb-empty__title">Chưa có đơn đặt sân nào</p>
            <p className="mb-empty__desc">
              {statusFilter
                ? "Không tìm thấy đơn ở trạng thái này. Thử chuyển sang tab khác."
                : "Tìm sân bóng rổ phù hợp và đặt lịch đầu tiên của bạn ngay."}
            </p>
            {!statusFilter && (
              <Link to="/courts" className="mb-btn mb-btn-navy">
                Khám phá danh sách sân
              </Link>
            )}
          </div>
        ) : (
          <div className="mb-list">
            {bookings.map((booking) => (
              <BookingCard
                key={booking._id}
                booking={booking}
                isCopied={copiedId === booking._id}
                isReviewed={Boolean(
                  booking.hasReviewed ||
                  booking.isReviewed ||
                  reviewedIds.has(booking._id),
                )}
                onCopyId={handleCopyId}
                onViewDetail={openDetailModal}
                onPayRemaining={(b, remainingAmount, method) => {
                  setPayMethod(
                    ONLINE_METHODS.includes(method) ? method : "VNPAY",
                  );
                  setPayTarget({ booking: b, remainingAmount });
                }}
                onReview={(b) => {
                  setReviewForm(EMPTY_REVIEW);
                  setReviewTarget(b);
                }}
                onCancel={(b, cancelPolicy) => {
                  setCancelReason("");
                  setCancelTarget({ booking: b, cancelPolicy });
                }}
              />
            ))}
          </div>
        )}

        {pagination.totalPages > 1 && (
          <div className="mb-pagination">
            <button
              type="button"
              className="mb-btn mb-btn-sm mb-btn-ghost"
              disabled={page <= 1}
              onClick={() => updateParams(statusFilter, page - 1)}
            >
              Trước
            </button>
            <span className="mb-pagination__text">
              Trang {pagination.page} / {pagination.totalPages}
            </span>
            <button
              type="button"
              className="mb-btn mb-btn-sm mb-btn-ghost"
              disabled={page >= pagination.totalPages}
              onClick={() => updateParams(statusFilter, page + 1)}
            >
              Sau
            </button>
          </div>
        )}
      </div>

      <BookingDetailModal
        detail={detailModal}
        onClose={() => setDetailModal(null)}
      />

      <PayRemainingModal
        target={payTarget}
        method={payMethod}
        loading={payLoading}
        onChangeMethod={setPayMethod}
        onConfirm={handleConfirmPay}
        onClose={() => setPayTarget(null)}
      />

      <CancelBookingModal
        target={cancelTarget}
        reason={cancelReason}
        loading={cancelLoading}
        onChangeReason={setCancelReason}
        onConfirm={handleConfirmCancel}
        onClose={() => setCancelTarget(null)}
      />

      <CourtReviewModal
        target={reviewTarget}
        form={reviewForm}
        loading={reviewLoading}
        onChangeForm={setReviewForm}
        onSubmit={handleSubmitReview}
        onClose={() => setReviewTarget(null)}
      />

      {toast && (
        <div
          className={`mb-toast ${
            toast.type === "success" ? "is-success" : "is-error"
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
