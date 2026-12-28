import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Eye,
  Mail,
  MapPin,
  Phone,
  Receipt,
  RefreshCw,
  RotateCcw,
  Tag,
  TrendingUp,
  Undo2,
  User,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import { useOutletContext, useSearchParams } from "react-router-dom";

import {
  adminCancelBooking,
  approveBooking,
  getBookingById,
  getBookings,
  getCourts,
  getRevenueSummary,
  markCodPaymentPaid,
} from "../../api/adminApi.js";

import "./AdminBookingsPage.css";

const BOOKING_STATUS_TABS = [
  { value: "", label: "Tất cả" },
  { value: "PENDING_APPROVAL", label: "Chờ duyệt" },
  { value: "CONFIRMED", label: "Đã xác nhận" },
  { value: "CANCELLED", label: "Đã hủy" },
];

const BOOKING_STATUS_META = {
  PENDING_APPROVAL: { label: "Chờ duyệt", cls: "is-pending" },
  CONFIRMED: { label: "Đã xác nhận", cls: "is-confirmed" },
  CANCELLED: { label: "Đã hủy", cls: "is-cancelled" },
};

const BOOKING_TYPE_LABELS = {
  CASUAL: "Chơi lẻ",
  PRACTICE: "Buổi tập",
  MATCH: "Trận đấu",
};

const PAYMENT_TYPE_LABELS = {
  FULL: "Trả đủ 100%",
  DEPOSIT: "Cọc 30%",
  REMAINING: "Trả nốt 70%",
};

const PAYMENT_STATUS_META = {
  PENDING: { label: "Chờ thu", cls: "is-pay-pending" },
  PAID: { label: "Đã thu", cls: "is-pay-paid" },
  FAILED: { label: "Thất bại", cls: "is-pay-failed" },
  REFUNDED: { label: "Đã hoàn", cls: "is-pay-refunded" },
  CANCELLED: { label: "Đã hủy", cls: "is-pay-cancelled" },
};

const formatVnd = (n) => `${Number(n || 0).toLocaleString("vi-VN")}₫`;

const formatDateShort = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const formatTime = (iso) => {
  if (!iso) return "--:--";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "--:--";
  return d.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
};

const formatDateTime = (iso) => {
  if (!iso) return "—";
  return `${formatTime(iso)} · ${formatDateShort(iso)}`;
};

const getDurationHours = (booking) => {
  if (booking?.durationHours) return booking.durationHours;
  const start = new Date(booking?.startTime).getTime();
  const end = new Date(booking?.endTime).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return 0;
  return Number(((end - start) / 3600000).toFixed(1));
};

const shortId = (id) => (id ? `#${String(id).slice(-6).toUpperCase()}` : "—");

export default function AdminBookingsPage() {
  const { showToast, updateBadges } = useOutletContext() || {};
  const [searchParams, setSearchParams] = useSearchParams();

  // Filters (nhận sẵn ?status= nếu bấm từ Dashboard)
  const [statusFilter, setStatusFilter] = useState(() =>
    (searchParams.get("status") || "").toUpperCase(),
  );
  const [typeFilter, setTypeFilter] = useState("");
  const [courtFilter, setCourtFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);

  // Data
  const [courts, setCourts] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 1,
  });
  const [pendingTotal, setPendingTotal] = useState(0);
  const [revenue, setRevenue] = useState({
    totalCollected: 0,
    totalRefunded: 0,
    netRevenue: 0,
    transactionCount: 0,
  });
  const [revenueError, setRevenueError] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [currentTime, setCurrentTime] = useState(0);

  // Detail modal
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailData, setDetailData] = useState(null);

  // Cancel modal
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState("");

  // Confirm modal (approve / mark COD paid)
  const [confirmAction, setConfirmAction] = useState(null);

  // Sync status tab -> URL query
  useEffect(() => {
    const next = new URLSearchParams(searchParams);
    if (statusFilter) next.set("status", statusFilter);
    else next.delete("status");
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  // Escape to close modals
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== "Escape" || busyId) return;
      if (confirmAction) setConfirmAction(null);
      else if (cancelTarget) setCancelTarget(null);
      else if (detailOpen) setDetailOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmAction, cancelTarget, detailOpen, busyId]);

  useEffect(() => {
    // Cập nhật đồng hồ sau khi render để phép so sánh thời gian trong JSX luôn thuần.
    const initialTimer = setTimeout(() => setCurrentTime(Date.now()), 0);
    const clockTimer = setInterval(() => setCurrentTime(Date.now()), 60_000);
    return () => {
      clearTimeout(initialTimer);
      clearInterval(clockTimer);
    };
  }, []);

  // Load courts dropdown once
  useEffect(() => {
    getCourts({ limit: 50 })
      .then((res) => setCourts(res.items || []))
      .catch(() => {});
  }, []);

  const requestPendingBadge = useCallback(
    () =>
      getBookings({
        status: "PENDING_APPROVAL",
        page: 1,
        limit: 1,
      }),
    [],
  );

  const fetchPendingBadge = useCallback(async () => {
    try {
      const res = await requestPendingBadge();
      const count = res.pagination?.total || 0;
      setPendingTotal(count);
      updateBadges?.({ pendingBookings: count });
    } catch {
      // Giữ badge hiện tại khi request gặp lỗi tạm thời.
    }
  }, [requestPendingBadge, updateBadges]);

  const requestRevenue = useCallback(
    () =>
      getRevenueSummary({
        from: fromDate || undefined,
        to: toDate ? `${toDate}T23:59:59.999Z` : undefined,
      }),
    [fromDate, toDate],
  );

  const fetchRevenue = useCallback(async () => {
    setRevenueError("");
    try {
      const res = await requestRevenue();
      const summary = res.summary || res;
      setRevenue({
        totalCollected: Number(summary.totalCollected || 0),
        totalRefunded: Number(summary.totalRefunded || 0),
        netRevenue: Number(summary.netRevenue || 0),
        transactionCount: Number(summary.transactionCount || 0),
      });
    } catch (err) {
      setRevenueError(err.message || "Không tải được doanh thu.");
    }
  }, [requestRevenue]);

  const requestBookings = useCallback(
    () =>
      getBookings({
        status: statusFilter,
        type: typeFilter,
        courtId: courtFilter,
        from: fromDate,
        to: toDate,
        page,
        limit: 12,
      }),
    [statusFilter, typeFilter, courtFilter, fromDate, toDate, page],
  );

  const startBookingsLoad = useCallback(() => {
    setLoading(true);
    setErrorMsg("");
  }, []);

  const fetchBookings = useCallback(async () => {
    startBookingsLoad();
    try {
      const res = await requestBookings();
      setBookings(res.items || []);
      setPagination(
        res.pagination || { page: 1, limit: 12, total: 0, totalPages: 1 },
      );
    } catch (err) {
      setErrorMsg(err.message || "Không thể tải danh sách đơn đặt sân.");
    } finally {
      setLoading(false);
    }
  }, [requestBookings, startBookingsLoad]);

  useEffect(() => {
    let isCurrentRequest = true;

    const loadBookings = async () => {
      try {
        const res = await requestBookings();
        if (!isCurrentRequest) return;
        setErrorMsg("");
        setBookings(res.items || []);
        setPagination(
          res.pagination || { page: 1, limit: 12, total: 0, totalPages: 1 },
        );
      } catch (err) {
        if (isCurrentRequest) {
          setErrorMsg(err.message || "Không thể tải danh sách đơn đặt sân.");
        }
      } finally {
        if (isCurrentRequest) setLoading(false);
      }
    };

    void loadBookings();
    return () => {
      // Bỏ qua kết quả cũ nếu bộ lọc đổi trước khi request hiện tại hoàn tất.
      isCurrentRequest = false;
    };
  }, [requestBookings]);

  useEffect(() => {
    let isCurrentRequest = true;

    const loadRevenue = async () => {
      try {
        const res = await requestRevenue();
        if (!isCurrentRequest) return;
        setRevenueError("");
        const summary = res.summary || res;
        setRevenue({
          totalCollected: Number(summary.totalCollected || 0),
          totalRefunded: Number(summary.totalRefunded || 0),
          netRevenue: Number(summary.netRevenue || 0),
          transactionCount: Number(summary.transactionCount || 0),
        });
      } catch (err) {
        if (isCurrentRequest) {
          setRevenueError(err.message || "Không tải được doanh thu.");
        }
      }
    };

    void loadRevenue();
    return () => {
      isCurrentRequest = false;
    };
  }, [requestRevenue]);

  useEffect(() => {
    let isCurrentRequest = true;

    const loadPendingBadge = async () => {
      try {
        const res = await requestPendingBadge();
        if (!isCurrentRequest) return;
        const count = res.pagination?.total || 0;
        setPendingTotal(count);
        updateBadges?.({ pendingBookings: count });
      } catch {
        // Giữ badge hiện tại khi request gặp lỗi tạm thời.
      }
    };

    void loadPendingBadge();
    return () => {
      isCurrentRequest = false;
    };
  }, [requestPendingBadge, updateBadges]);

  const refreshAll = async () => {
    await Promise.all([fetchBookings(), fetchRevenue(), fetchPendingBadge()]);
  };

  const resetFilters = () => {
    const filtersChanged = Boolean(
      statusFilter ||
      typeFilter ||
      courtFilter ||
      fromDate ||
      toDate ||
      page !== 1,
    );
    if (filtersChanged) startBookingsLoad();
    setStatusFilter("");
    setTypeFilter("");
    setCourtFilter("");
    setFromDate("");
    setToDate("");
    setPage(1);
  };

  const openDetailModal = async (bookingId) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailData(null);
    try {
      const res = await getBookingById(bookingId);
      setDetailData({ booking: res.booking, payments: res.payments || [] });
    } catch (err) {
      showToast?.(err.message || "Không tải được chi tiết đơn.", "error");
      setDetailOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(String(text));
      showToast?.("Đã sao chép mã đơn.", "success");
    } catch {
      showToast?.("Không thể sao chép tự động.", "error");
    }
  };

  const runConfirmedAction = async () => {
    if (!confirmAction) return;
    const { type, bookingId, paymentId } = confirmAction;
    setBusyId(bookingId || paymentId);
    try {
      if (type === "approve") {
        await approveBooking(bookingId);
        showToast?.("Đã duyệt và xác nhận đơn đặt sân.", "success");
      } else if (type === "mark_cod") {
        await markCodPaymentPaid(paymentId);
        showToast?.("Đã xác nhận thu tiền mặt COD.", "success");
      }
      setConfirmAction(null);
      await refreshAll();
      if (detailOpen && detailData?.booking?._id === bookingId) {
        const refreshed = await getBookingById(bookingId);
        setDetailData({
          booking: refreshed.booking,
          payments: refreshed.payments || [],
        });
      }
    } catch (err) {
      showToast?.(err.message || "Thao tác thất bại.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmCancel = async (e) => {
    e.preventDefault();
    if (!cancelTarget) return;
    const bookingId = cancelTarget._id;
    setBusyId(bookingId);
    try {
      await adminCancelBooking(bookingId, cancelReason.trim());
      showToast?.(
        "Đã hủy đơn (tự động hoàn 100% nếu đã thanh toán).",
        "success",
      );
      setCancelTarget(null);
      setCancelReason("");
      await refreshAll();
      if (detailOpen && detailData?.booking?._id === bookingId) {
        const refreshed = await getBookingById(bookingId);
        setDetailData({
          booking: refreshed.booking,
          payments: refreshed.payments || [],
        });
      }
    } catch (err) {
      showToast?.(err.message || "Hủy đơn thất bại.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const hasFilters = Boolean(typeFilter || courtFilter || fromDate || toDate);

  return (
    <div className="admin-bookings">
      {/* Revenue summary KPIs */}
      <div className="ab-kpi-grid">
        <div className="ab-kpi-card">
          <div className="ab-kpi-icon is-blue">
            <Wallet size={20} />
          </div>
          <div>
            <span>Tổng đã thu</span>
            <strong>{formatVnd(revenue.totalCollected)}</strong>
          </div>
        </div>

        <div className="ab-kpi-card">
          <div className="ab-kpi-icon is-rose">
            <Undo2 size={20} />
          </div>
          <div>
            <span>Đã hoàn tiền</span>
            <strong>{formatVnd(revenue.totalRefunded)}</strong>
          </div>
        </div>

        <div className="ab-kpi-card">
          <div className="ab-kpi-icon is-green">
            <TrendingUp size={20} />
          </div>
          <div>
            <span>Doanh thu ròng</span>
            <strong>{formatVnd(revenue.netRevenue)}</strong>
          </div>
        </div>

        <div className="ab-kpi-card">
          <div className="ab-kpi-icon is-slate">
            <Receipt size={20} />
          </div>
          <div>
            <span>Số giao dịch</span>
            <strong>{revenue.transactionCount}</strong>
          </div>
        </div>
      </div>

      {revenueError && (
        <div className="ab-note-warn">
          <AlertTriangle size={15} />
          <span>Doanh thu: {revenueError}</span>
        </div>
      )}

      {/* Tabs + Refresh */}
      <div className="ab-tabs-row">
        <div className="ab-tabs" role="tablist">
          {BOOKING_STATUS_TABS.map((tab) => (
            <button
              key={tab.value || "all"}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab.value}
              className={`ab-tab ${statusFilter === tab.value ? "is-active" : ""}`}
              onClick={() => {
                if (statusFilter !== tab.value || page !== 1) {
                  startBookingsLoad();
                }
                setStatusFilter(tab.value);
                setPage(1);
              }}
            >
              <span>{tab.label}</span>
              {tab.value === "PENDING_APPROVAL" && pendingTotal > 0 && (
                <span className="ab-tab-badge">{pendingTotal}</span>
              )}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="ab-btn ab-btn-ghost"
          onClick={refreshAll}
          disabled={loading}
        >
          <RefreshCw size={15} className={loading ? "ab-spin" : ""} />
          <span>Làm mới</span>
        </button>
      </div>

      {/* Filters */}
      <div className="ab-toolbar">
        <select
          value={typeFilter}
          onChange={(e) => {
            if (typeFilter !== e.target.value) startBookingsLoad();
            setTypeFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Mọi mục đích</option>
          <option value="CASUAL">Chơi lẻ</option>
          <option value="PRACTICE">Buổi tập</option>
          <option value="MATCH">Trận đấu</option>
        </select>

        <select
          value={courtFilter}
          onChange={(e) => {
            if (courtFilter !== e.target.value) startBookingsLoad();
            setCourtFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Tất cả sân</option>
          {courts.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>

        <div className="ab-date-group">
          <span>Từ ngày</span>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              if (fromDate !== e.target.value) startBookingsLoad();
              setFromDate(e.target.value);
              setPage(1);
            }}
          />
          <span>đến</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => {
              if (toDate !== e.target.value) startBookingsLoad();
              setToDate(e.target.value);
              setPage(1);
            }}
          />
        </div>

        {hasFilters && (
          <button
            type="button"
            className="ab-btn ab-btn-ghost"
            onClick={resetFilters}
          >
            <RotateCcw size={14} />
            <span>Xóa lọc</span>
          </button>
        )}
      </div>

      {/* Bookings table */}
      <div className="ab-card">
        {loading ? (
          <div className="ab-state">
            <div className="ab-spinner" />
            <span>Đang tải đơn đặt sân...</span>
          </div>
        ) : errorMsg ? (
          <div className="ab-state is-error">
            <AlertTriangle size={22} />
            <span>{errorMsg}</span>
            <button
              type="button"
              className="ab-btn ab-btn-ghost"
              onClick={refreshAll}
            >
              Thử lại
            </button>
          </div>
        ) : bookings.length === 0 ? (
          <div className="ab-state">
            <Receipt size={26} />
            <span>Không có đơn đặt sân nào khớp bộ lọc.</span>
          </div>
        ) : (
          <div className="ab-table-wrap">
            <table className="ab-table">
              <thead>
                <tr>
                  <th>Mã đơn</th>
                  <th>Người đặt</th>
                  <th>Sân & Lịch đá</th>
                  <th>Thanh toán</th>
                  <th>Trạng thái</th>
                  <th className="ab-col-actions">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((b) => {
                  const st =
                    BOOKING_STATUS_META[b.status] ||
                    BOOKING_STATUS_META.PENDING_APPROVAL;
                  const payments = Array.isArray(b.payments) ? b.payments : [];
                  const latestPayment = payments[0] || null;
                  const pendingCod =
                    b.status === "CONFIRMED"
                      ? payments.find(
                          (p) => p.method === "COD" && p.status === "PENDING",
                        )
                      : null;
                  const isPastStart =
                    new Date(b.startTime).getTime() <= currentTime;
                  const isBusy = busyId === b._id;
                  const bookerName =
                    b.contactInfo?.fullName ||
                    b.bookedBy?.userId?.name ||
                    "Người chơi";
                  const bookerPhone =
                    b.contactInfo?.phone || b.bookedBy?.userId?.phone || "—";

                  return (
                    <tr key={b._id}>
                      <td>
                        <div className="ab-id-row">
                          <strong>{shortId(b._id)}</strong>
                          <button
                            type="button"
                            className="ab-copy-btn"
                            title="Sao chép full ID"
                            onClick={() => copyText(b._id)}
                          >
                            <Copy size={12} />
                          </button>
                        </div>
                        <div className="ab-sub-row">
                          <span className="ab-type-chip">
                            {BOOKING_TYPE_LABELS[b.type] || b.type}
                          </span>
                          <span>{formatDateShort(b.createdAt)}</span>
                        </div>
                      </td>

                      <td>
                        <div className="ab-cell-main">{bookerName}</div>
                        <div className="ab-cell-sub">{bookerPhone}</div>
                      </td>

                      <td>
                        <div className="ab-cell-main">
                          {b.courtId?.name || "Sân không xác định"}
                        </div>
                        <div className="ab-cell-sub">
                          <Clock size={12} />
                          <span>
                            {formatTime(b.startTime)}–{formatTime(b.endTime)} ·{" "}
                            {formatDateShort(b.startTime)} (
                            {getDurationHours(b)}h · {b.playerCount} người)
                          </span>
                        </div>
                        {b.status === "PENDING_APPROVAL" && isPastStart && (
                          <div className="ab-past-warn">Đã quá giờ đá</div>
                        )}
                      </td>

                      <td>
                        <div className="ab-money-row">
                          <strong>{formatVnd(b.totalPrice)}</strong>
                          {b.promotionCodeSnapshot && b.discountAmount > 0 && (
                            <span className="ab-promo-chip">
                              <Tag size={11} />
                              {b.promotionCodeSnapshot} (-
                              {formatVnd(b.discountAmount)})
                            </span>
                          )}
                        </div>
                        {latestPayment ? (
                          <div className="ab-pay-line">
                            <span>
                              {PAYMENT_TYPE_LABELS[latestPayment.paymentType] ||
                                latestPayment.paymentType}{" "}
                              · {latestPayment.method}
                            </span>
                            <span
                              className={`ab-pay-badge ${
                                PAYMENT_STATUS_META[latestPayment.status]
                                  ?.cls || ""
                              }`}
                            >
                              {PAYMENT_STATUS_META[latestPayment.status]
                                ?.label || latestPayment.status}
                            </span>
                          </div>
                        ) : (
                          <div className="ab-cell-sub">Chưa có giao dịch</div>
                        )}
                      </td>

                      <td>
                        <span className={`ab-status ${st.cls}`}>
                          {st.label}
                        </span>
                      </td>

                      <td className="ab-col-actions">
                        <div className="ab-row-actions">
                          <button
                            type="button"
                            className="ab-icon-btn"
                            title="Xem chi tiết & giao dịch"
                            onClick={() => openDetailModal(b._id)}
                          >
                            <Eye size={15} />
                          </button>

                          {b.status === "PENDING_APPROVAL" && (
                            <button
                              type="button"
                              className="ab-action-pill is-approve"
                              disabled={isBusy || isPastStart}
                              title={
                                isPastStart
                                  ? "Không thể duyệt đơn đã quá giờ đá"
                                  : "Duyệt đơn đặt sân"
                              }
                              onClick={() =>
                                setConfirmAction({
                                  type: "approve",
                                  bookingId: b._id,
                                  booking: b,
                                })
                              }
                            >
                              <CheckCircle2 size={14} />
                              <span>Duyệt</span>
                            </button>
                          )}

                          {pendingCod && (
                            <button
                              type="button"
                              className="ab-action-pill is-cod"
                              disabled={isBusy}
                              title="Xác nhận đã thu tiền mặt tại sân"
                              onClick={() =>
                                setConfirmAction({
                                  type: "mark_cod",
                                  bookingId: b._id,
                                  paymentId: pendingCod._id,
                                  amount: pendingCod.amount,
                                  booking: b,
                                })
                              }
                            >
                              <Banknote size={14} />
                              <span>Thu COD</span>
                            </button>
                          )}

                          {b.status !== "CANCELLED" && (
                            <button
                              type="button"
                              className="ab-icon-btn is-danger"
                              title="Hủy đơn (hoàn 100% nếu đã trả)"
                              disabled={isBusy}
                              onClick={() => {
                                setCancelTarget(b);
                                setCancelReason("");
                              }}
                            >
                              <XCircle size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!loading && pagination.totalPages > 1 && (
          <div className="ab-pagination">
            <span>
              Trang <strong>{pagination.page}</strong> / {pagination.totalPages}{" "}
              ({pagination.total} đơn)
            </span>
            <div className="ab-page-btns">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => {
                  startBookingsLoad();
                  setPage((p) => Math.max(1, p - 1));
                }}
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => {
                  startBookingsLoad();
                  setPage((p) => Math.min(pagination.totalPages, p + 1));
                }}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Booking detail modal */}
      {detailOpen && (
        <div
          className="ab-modal-overlay"
          onClick={() => !busyId && setDetailOpen(false)}
        >
          <div
            className="ab-modal ab-modal-lg"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ab-modal-head">
              <h2>
                Chi tiết đơn{" "}
                {detailData?.booking ? shortId(detailData.booking._id) : ""}
              </h2>
              <button
                type="button"
                className="ab-close-btn"
                onClick={() => setDetailOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="ab-modal-body">
              {detailLoading || !detailData?.booking ? (
                <div className="ab-state">
                  <div className="ab-spinner" />
                  <span>Đang tải chi tiết...</span>
                </div>
              ) : (
                <BookingDetailContent
                  booking={detailData.booking}
                  payments={detailData.payments}
                  busyId={busyId}
                  currentTime={currentTime}
                  onApprove={() =>
                    setConfirmAction({
                      type: "approve",
                      bookingId: detailData.booking._id,
                      booking: detailData.booking,
                    })
                  }
                  onMarkCod={(p) =>
                    setConfirmAction({
                      type: "mark_cod",
                      bookingId: detailData.booking._id,
                      paymentId: p._id,
                      amount: p.amount,
                      booking: detailData.booking,
                    })
                  }
                  onCancel={() => {
                    setCancelTarget(detailData.booking);
                    setCancelReason("");
                  }}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirm Approve / Mark COD modal */}
      {confirmAction && (
        <div
          className="ab-modal-overlay"
          onClick={() => !busyId && setConfirmAction(null)}
        >
          <div
            className="ab-modal ab-modal-sm"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ab-modal-head">
              <h2>
                {confirmAction.type === "approve"
                  ? "Xác nhận duyệt đơn"
                  : "Xác nhận đã thu COD"}
              </h2>
              <button
                type="button"
                className="ab-close-btn"
                onClick={() => setConfirmAction(null)}
                disabled={Boolean(busyId)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="ab-modal-body">
              <p className="ab-confirm-text">
                {confirmAction.type === "approve" ? (
                  <>
                    Duyệt đơn{" "}
                    <strong>{shortId(confirmAction.bookingId)}</strong> tại{" "}
                    <strong>{confirmAction.booking?.courtId?.name}</strong>? Đơn
                    sẽ chuyển sang <strong>CONFIRMED</strong> (đơn online
                    VNPAY/MOMO tự đánh dấu <strong>PAID</strong>; đơn COD giữ{" "}
                    <strong>PENDING</strong> chờ thu tiền mặt).
                  </>
                ) : (
                  <>
                    Xác nhận đã thu đủ{" "}
                    <strong>{formatVnd(confirmAction.amount)}</strong> tiền mặt
                    tại sân cho đơn{" "}
                    <strong>{shortId(confirmAction.bookingId)}</strong>? Giao
                    dịch sẽ được cộng vào doanh thu ngay.
                  </>
                )}
              </p>
              <div className="ab-modal-foot">
                <button
                  type="button"
                  className="ab-btn ab-btn-ghost"
                  onClick={() => setConfirmAction(null)}
                  disabled={Boolean(busyId)}
                >
                  Đóng
                </button>
                <button
                  type="button"
                  className="ab-btn ab-btn-primary"
                  onClick={runConfirmedAction}
                  disabled={Boolean(busyId)}
                >
                  {busyId ? "Đang xử lý..." : "Xác nhận"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cancel modal */}
      {cancelTarget && (
        <div
          className="ab-modal-overlay"
          onClick={() => !busyId && setCancelTarget(null)}
        >
          <div
            className="ab-modal ab-modal-sm"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ab-modal-head">
              <h2>Hủy đơn {shortId(cancelTarget._id)}</h2>
              <button
                type="button"
                className="ab-close-btn"
                onClick={() => setCancelTarget(null)}
                disabled={Boolean(busyId)}
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleConfirmCancel} className="ab-modal-body">
              <p className="ab-confirm-text">
                Nếu đơn đã thanh toán (<strong>CONFIRMED</strong>), hệ thống sẽ{" "}
                <strong>hoàn lại 100%</strong> số tiền đã thu và trả lại lượt mã
                giảm giá (nếu có).
              </p>
              <label className="ab-field">
                <span>Lý do hủy (tối đa 300 ký tự)</span>
                <textarea
                  rows={3}
                  maxLength={300}
                  placeholder="VD: Sân bảo trì đột xuất / mưa lớn..."
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                />
              </label>
              <div className="ab-modal-foot">
                <button
                  type="button"
                  className="ab-btn ab-btn-ghost"
                  onClick={() => setCancelTarget(null)}
                  disabled={Boolean(busyId)}
                >
                  Giữ lại
                </button>
                <button
                  type="submit"
                  className="ab-btn ab-btn-danger"
                  disabled={Boolean(busyId)}
                >
                  {busyId ? "Đang hủy..." : "Xác nhận hủy"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function BookingDetailContent({
  booking,
  payments,
  busyId,
  currentTime,
  onApprove,
  onMarkCod,
  onCancel,
}) {
  const st =
    BOOKING_STATUS_META[booking.status] || BOOKING_STATUS_META.PENDING_APPROVAL;
  const userInfo = booking.bookedBy?.userId || {};
  const accountEmail = userInfo.accountId?.email || "";
  const pendingCod =
    booking.status === "CONFIRMED"
      ? payments.find((p) => p.method === "COD" && p.status === "PENDING")
      : null;
  const isPastStart = new Date(booking.startTime).getTime() <= currentTime;
  const isBusy = busyId === booking._id;
  const originalPrice =
    Number(booking.totalPrice || 0) + Number(booking.discountAmount || 0);

  return (
    <div className="ab-detail">
      <div className="ab-detail-top">
        <span className={`ab-status ${st.cls}`}>{st.label}</span>
        <span className="ab-type-chip">
          {BOOKING_TYPE_LABELS[booking.type] || booking.type}
        </span>
        <span className="ab-detail-created">
          Tạo lúc {formatDateTime(booking.createdAt)}
        </span>
      </div>

      <div className="ab-detail-grid">
        <div className="ab-detail-box">
          <h4>Thông tin sân & lịch đá</h4>
          <p className="ab-detail-strong">{booking.courtId?.name || "—"}</p>
          <p className="ab-detail-line">
            <MapPin size={13} />
            <span>
              {[
                booking.courtId?.address?.street,
                booking.courtId?.address?.ward,
                booking.courtId?.address?.city,
                booking.courtId?.address?.province,
              ]
                .filter(Boolean)
                .join(", ")}
            </span>
          </p>
          <p className="ab-detail-line">
            <Clock size={13} />
            <span>
              {formatTime(booking.startTime)}–{formatTime(booking.endTime)} ·{" "}
              {formatDateShort(booking.startTime)} ({getDurationHours(booking)}{" "}
              giờ)
            </span>
          </p>
          <p className="ab-detail-line">
            Số người chơi: <strong>{booking.playerCount}</strong> · Giá chụp:{" "}
            <strong>{formatVnd(booking.pricePerHourSnapshot)}/giờ</strong>
          </p>
        </div>

        <div className="ab-detail-box">
          <h4>Người đặt sân</h4>
          <p className="ab-detail-line">
            <User size={13} />
            <span>{booking.contactInfo?.fullName || userInfo.name || "—"}</span>
          </p>
          <p className="ab-detail-line">
            <Phone size={13} />
            <span>{booking.contactInfo?.phone || userInfo.phone || "—"}</span>
          </p>
          <p className="ab-detail-line">
            <Mail size={13} />
            <span>{booking.contactInfo?.email || accountEmail || "—"}</span>
          </p>
          {booking.approvedAt && (
            <p className="ab-detail-line ab-muted">
              Duyệt bởi {booking.approvedBy?.email || "Admin"} lúc{" "}
              {formatDateTime(booking.approvedAt)}
            </p>
          )}
          {booking.cancelledAt && (
            <p className="ab-detail-line ab-cancel-note">
              Hủy bởi {booking.cancelledBy?.email || "Người dùng"} lúc{" "}
              {formatDateTime(booking.cancelledAt)}
              {booking.cancelReason ? ` — Lý do: ${booking.cancelReason}` : ""}
            </p>
          )}
        </div>
      </div>

      {/* Money summary */}
      <div className="ab-money-box">
        <div>
          <span>Tạm tính</span>
          <strong>{formatVnd(originalPrice)}</strong>
        </div>
        <div>
          <span>
            Giảm giá{" "}
            {booking.promotionCodeSnapshot
              ? `(${booking.promotionCodeSnapshot})`
              : ""}
          </span>
          <strong className="ab-discount">
            -{formatVnd(booking.discountAmount)}
          </strong>
        </div>
        <div className="ab-money-total">
          <span>Tổng thanh toán</span>
          <strong>{formatVnd(booking.totalPrice)}</strong>
        </div>
      </div>

      {/* Payments history */}
      <div className="ab-detail-box">
        <h4>Lịch sử giao dịch ({payments.length})</h4>
        {payments.length === 0 ? (
          <p className="ab-detail-line ab-muted">Chưa có giao dịch nào.</p>
        ) : (
          <div className="ab-pay-table-wrap">
            <table className="ab-pay-table">
              <thead>
                <tr>
                  <th>Đợt</th>
                  <th>Phương thức</th>
                  <th>Số tiền</th>
                  <th>Trạng thái</th>
                  <th>Mã GD / Hoàn tiền</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p._id}>
                    <td>
                      {PAYMENT_TYPE_LABELS[p.paymentType] || p.paymentType}
                    </td>
                    <td>{p.method}</td>
                    <td className="ab-num">
                      <strong>{formatVnd(p.amount)}</strong>
                    </td>
                    <td>
                      <span
                        className={`ab-pay-badge ${
                          PAYMENT_STATUS_META[p.status]?.cls || ""
                        }`}
                      >
                        {PAYMENT_STATUS_META[p.status]?.label || p.status}
                      </span>
                    </td>
                    <td>
                      <div className="ab-cell-sub">
                        {p.transactionRef || "—"}
                      </div>
                      {p.paidAt && (
                        <div className="ab-cell-sub">
                          Thu: {formatDateTime(p.paidAt)}
                        </div>
                      )}
                      {p.refundAmount > 0 && (
                        <div className="ab-refund-line">
                          Hoàn: {formatVnd(p.refundAmount)} (
                          {formatDateTime(p.refundedAt)})
                        </div>
                      )}
                      {p.note && <div className="ab-cell-sub">{p.note}</div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="ab-modal-foot">
        {booking.status === "PENDING_APPROVAL" && (
          <button
            type="button"
            className="ab-btn ab-btn-primary"
            disabled={isBusy || isPastStart}
            onClick={onApprove}
          >
            <CheckCircle2 size={15} />
            <span>Duyệt đơn</span>
          </button>
        )}
        {pendingCod && (
          <button
            type="button"
            className="ab-btn ab-btn-cod"
            disabled={isBusy}
            onClick={() => onMarkCod(pendingCod)}
          >
            <Banknote size={15} />
            <span>Xác nhận thu COD ({formatVnd(pendingCod.amount)})</span>
          </button>
        )}
        {booking.status !== "CANCELLED" && (
          <button
            type="button"
            className="ab-btn ab-btn-danger"
            disabled={isBusy}
            onClick={onCancel}
          >
            <XCircle size={15} />
            <span>Hủy & Hoàn 100%</span>
          </button>
        )}
      </div>
    </div>
  );
}
