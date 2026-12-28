// đua thang nay vao folder dashboard de lam featuese
// chuan feature tach thanh component, hooks, ... roi dua syles
// co admin css vao folder dashboard nay luon
import { useState } from "react";
import {
  ArrowUpRight,
  Building2,
  CalendarDays,
  CircleAlert,
  Clock3,
  CreditCard,
  MapPin,
  RefreshCw,
  TriangleAlert,
  UsersRound,
} from "lucide-react";
import { Link, useOutletContext } from "react-router-dom";

import { approveBooking } from "../api/adminApi.js";

import "../styles/admin.css";

const STATUS_LABELS = {
  PENDING_APPROVAL: "Chờ duyệt",
  PENDING_PAYMENT: "Chờ thanh toán",
  CONFIRMED: "Đã xác nhận",
  CANCELLED: "Đã hủy",
  EXPIRED: "Hết hạn",
};

const formatCurrency = (value = 0) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value);

const formatNumber = (value = 0) =>
  new Intl.NumberFormat("vi-VN").format(value);

const formatDate = (value) => {
  if (!value) return "—";
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
  }).format(new Date(value));
};

const formatDateTime = (value) => {
  if (!value) return "Chưa có thời gian";
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
};

const getBookingPlayerName = (booking) =>
  booking.bookedBy?.userId?.name || "Người chơi";

const getMatchScore = (match) => {
  // Chấp nhận tên field cũ để dashboard vẫn đọc được match được lưu trước khi schema đổi.
  const scoreA =
    match.result?.teamASubmission?.scoreA ??
    match.result?.teamASubmission?.teamAScore;
  const scoreB =
    match.result?.teamASubmission?.scoreB ??
    match.result?.teamASubmission?.teamBScore;
  if (scoreA === undefined || scoreB === undefined) return "Chưa có tỉ số";
  return `${scoreA} - ${scoreB}`;
};

const RevenueChart = ({ items = [] }) => {
  const chartItems = items.slice(-30);
  const maxValue = Math.max(
    ...chartItems.map((item) => item.grossCollected),
    1,
  );

  return (
    <div className="admin-revenue-chart">
      {chartItems.map((item, index) => {
        const height = Math.max((item.grossCollected / maxValue) * 100, 3);
        const showLabel =
          index === 0 ||
          index === chartItems.length - 1 ||
          index % Math.ceil(chartItems.length / 6) === 0;
        return (
          <div className="admin-chart-column" key={item.date}>
            <div className="admin-chart-bar-wrap">
              <div
                className="admin-chart-bar"
                style={{ height: `${height}%` }}
                title={`${item.date}: ${formatCurrency(item.grossCollected)}`}
              />
            </div>
            <span>{showLabel ? formatDate(item.date) : ""}</span>
          </div>
        );
      })}
      {chartItems.length === 0 && (
        <div className="admin-chart-empty">Chưa có dữ liệu doanh thu.</div>
      )}
    </div>
  );
};

const BookingStatusChart = ({ items = [] }) => {
  const total = items.reduce((sum, item) => sum + item.count, 0);
  const colors = ["#f59e0b", "#0284c7", "#10b981", "#94a3b8", "#64748b"];
  let currentAngle = 0;
  // Tính từng cung theo tỉ lệ số booking của mỗi trạng thái.
  const segments = items.map((item, index) => {
    const start = currentAngle;
    const portion = total > 0 ? (item.count / total) * 360 : 0;
    currentAngle += portion;
    return `${colors[index % colors.length]} ${start}deg ${currentAngle}deg`;
  });
  const chartBackground =
    total > 0
      ? `conic-gradient(${segments.join(", ")})`
      : "conic-gradient(#e2e8f0 0deg 360deg)";

  return (
    <div className="admin-booking-chart-content">
      <div
        className="admin-donut"
        style={{ background: chartBackground }}
        role="img"
        aria-label={`Tổng cộng ${formatNumber(total)} đơn đặt sân`}
      >
        <span>
          <strong>{formatNumber(total)}</strong>
          <small>đơn</small>
        </span>
      </div>
      <ul className="admin-status-legend">
        {items.map((item, index) => (
          <li key={item.status}>
            <span
              className="admin-legend-dot"
              style={{ backgroundColor: colors[index % colors.length] }}
            />
            <span>{STATUS_LABELS[item.status] || item.status}</span>
            <strong>{formatNumber(item.count)}</strong>
          </li>
        ))}
        {items.length === 0 && <li>Chưa có dữ liệu đơn đặt sân.</li>}
      </ul>
    </div>
  );
};

const AdminDashboardPage = () => {
  const { dashboardData, dashboardLoading, dashboardError, refreshDashboard } =
    useOutletContext();
  const [period, setPeriod] = useState("30d");
  const [dateRange, setDateRange] = useState({ from: "", to: "" });
  const [appliedFilters, setAppliedFilters] = useState({ period: "30d" });
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [approvingId, setApprovingId] = useState("");

  const kpis = dashboardData?.kpis || {};
  const charts = dashboardData?.charts || {};
  const actionRequired = dashboardData?.actionRequired || {};

  const handlePeriodChange = async (event) => {
    const nextPeriod = event.target.value;
    setPeriod(nextPeriod);
    setDateRange({ from: "", to: "" });
    const filters = { period: nextPeriod };
    setAppliedFilters(filters);
    await refreshDashboard(filters);
  };

  const handleDateRangeChange = (event) => {
    const { name, value } = event.target;
    setDateRange((current) => ({ ...current, [name]: value }));
  };

  const handleCustomRangeSubmit = async (event) => {
    event.preventDefault();
    if (!dateRange.from || !dateRange.to) return;
    const filters = { ...dateRange };
    setAppliedFilters(filters);
    await refreshDashboard(filters);
  };

  const handleApproveBooking = async (bookingId) => {
    setApprovingId(bookingId);
    setActionError("");
    setActionMessage("");
    try {
      const result = await approveBooking(bookingId);
      setActionMessage(result.message || "Đã duyệt đơn đặt sân.");
      await refreshDashboard(appliedFilters);
    } catch (error) {
      setActionError(
        error.response?.data?.message ||
          error.message ||
          "Không thể duyệt đơn đặt sân.",
      );
    } finally {
      setApprovingId("");
    }
  };

  const statCards = [
    {
      label: "Doanh thu ròng",
      value: formatCurrency(kpis.revenue?.netRevenue),
      description: `${formatNumber(kpis.revenue?.transactionCount)} giao dịch`,
      icon: CreditCard,
      color: "blue",
    },
    {
      label: "Đơn chờ duyệt",
      value: formatNumber(kpis.pendingBookings),
      description: "Cần xử lý",
      icon: Clock3,
      color: "amber",
    },
    {
      label: "Trận cần phân xử",
      value: formatNumber(kpis.disputedMatches),
      description: "Đang tranh chấp",
      icon: TriangleAlert,
      color: "red",
    },
    {
      label: "Người chơi hoạt động",
      value: formatNumber(kpis.activePlayers),
      description: `${formatNumber(kpis.totalPlayers)} tài khoản người chơi`,
      icon: UsersRound,
      color: "green",
    },
  ];

  return (
    <section className="admin-page">
      <div className="admin-page-heading admin-dashboard-heading">
        <div>
          <p className="admin-eyebrow">SYSTEM OVERVIEW</p>
          <h1>Tổng quan hệ thống</h1>
          <p>Theo dõi hoạt động và các chỉ số chính của Ocean&apos;s Nino.</p>
        </div>
        <button
          type="button"
          className="admin-button admin-button-secondary"
          onClick={() => refreshDashboard(appliedFilters)}
          disabled={dashboardLoading}
        >
          <RefreshCw
            className={dashboardLoading ? "is-spinning" : ""}
            aria-hidden="true"
          />
          Làm mới
        </button>
      </div>

      <div className="admin-filters">
        <label>
          Khoảng thời gian
          <select value={period} onChange={handlePeriodChange}>
            <option value="7d">7 ngày gần nhất</option>
            <option value="30d">30 ngày gần nhất</option>
            <option value="month">Tháng này</option>
          </select>
        </label>
        <form className="admin-custom-range" onSubmit={handleCustomRangeSubmit}>
          <label>
            Từ ngày
            <input
              type="date"
              name="from"
              value={dateRange.from}
              onChange={handleDateRangeChange}
            />
          </label>
          <label>
            Đến ngày
            <input
              type="date"
              name="to"
              value={dateRange.to}
              onChange={handleDateRangeChange}
            />
          </label>
          <button
            type="submit"
            className="admin-button admin-button-primary"
            disabled={!dateRange.from || !dateRange.to || dashboardLoading}
          >
            Áp dụng
          </button>
        </form>
      </div>

      {dashboardError && (
        <div className="admin-alert admin-alert-error" role="alert">
          <CircleAlert aria-hidden="true" />
          <span>{dashboardError}</span>
        </div>
      )}
      {actionError && (
        <div className="admin-alert admin-alert-error" role="alert">
          <CircleAlert aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      )}
      {actionMessage && (
        <div className="admin-alert admin-alert-success" role="status">
          <span>{actionMessage}</span>
        </div>
      )}

      <div className="admin-stats-grid">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <article
              className={`admin-stat-card is-${card.color}`}
              key={card.label}
            >
              <div className="admin-stat-card-top">
                <span>{card.label}</span>
                <span className="admin-stat-icon">
                  <Icon aria-hidden="true" />
                </span>
              </div>
              <strong>{dashboardLoading ? "—" : card.value}</strong>
              <small>{card.description}</small>
            </article>
          );
        })}
      </div>

      <div className="admin-secondary-stats">
        <div>
          <Building2 aria-hidden="true" />
          <span>Sân đang hoạt động</span>
          <strong>
            {formatNumber(kpis.availableCourts)} /{" "}
            {formatNumber(kpis.totalCourts)}
          </strong>
        </div>
        <div>
          <UsersRound aria-hidden="true" />
          <span>Đội đang hoạt động</span>
          <strong>{formatNumber(kpis.activeTeams)}</strong>
        </div>
        <div>
          <CreditCard aria-hidden="true" />
          <span>COD chờ thu</span>
          <strong>{formatNumber(kpis.pendingCodPayments)}</strong>
        </div>
        <div>
          <ArrowUpRight aria-hidden="true" />
          <span>Đã hoàn tiền</span>
          <strong>{formatCurrency(kpis.revenue?.totalRefunded)}</strong>
        </div>
      </div>

      <div className="admin-dashboard-grid">
        <article className="admin-panel admin-revenue-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>Doanh thu theo ngày</h2>
              <p>
                {dashboardData?.range?.from || "—"} –{" "}
                {dashboardData?.range?.to || "—"}
              </p>
            </div>
            <CalendarDays aria-hidden="true" />
          </div>
          {dashboardLoading ? (
            <div className="admin-panel-loading">Đang tải biểu đồ...</div>
          ) : (
            <RevenueChart items={charts.revenueByDay} />
          )}
        </article>

        <article className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>Trạng thái đơn đặt sân</h2>
              <p>Phân bổ theo trạng thái hiện tại</p>
            </div>
          </div>
          {dashboardLoading ? (
            <div className="admin-panel-loading">Đang tải...</div>
          ) : (
            <BookingStatusChart items={charts.bookingsByStatus} />
          )}
        </article>

        <article className="admin-panel admin-top-courts-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>Top sân được đặt</h2>
              <p>Các sân có nhiều booking đã xác nhận</p>
            </div>
            <MapPin aria-hidden="true" />
          </div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Sân</th>
                  <th>Khu vực</th>
                  <th>Lượt đặt</th>
                  <th>Giá trị đặt</th>
                </tr>
              </thead>
              <tbody>
                {(charts.topCourts || []).map((court) => (
                  <tr key={court.courtId}>
                    <td>
                      <strong>{court.name}</strong>
                      <small>{court.courtType}</small>
                    </td>
                    <td>{court.region}</td>
                    <td>{formatNumber(court.bookingCount)}</td>
                    <td>{formatCurrency(court.bookingValue)}</td>
                  </tr>
                ))}
                {!dashboardLoading && (charts.topCourts || []).length === 0 && (
                  <tr>
                    <td colSpan="4" className="admin-empty-cell">
                      Chưa có dữ liệu sân được đặt trong khoảng này.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>

        <article className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>Đơn đặt sân chờ duyệt</h2>
              <p>{formatNumber(kpis.pendingBookings)} đơn cần xử lý</p>
            </div>
            <Link to="/admin/bookings" aria-label="Mở quản lý đặt sân">
              <ArrowUpRight aria-hidden="true" />
            </Link>
          </div>
          <div className="admin-action-list">
            {(actionRequired.pendingBookings || []).map((booking) => (
              <div className="admin-action-item" key={booking._id}>
                <div className="admin-action-copy">
                  <strong>{booking.courtId?.name || "Sân bóng"}</strong>
                  <span>
                    {getBookingPlayerName(booking)} ·{" "}
                    {formatDateTime(booking.startTime)}
                  </span>
                  <small>{formatCurrency(booking.totalPrice)}</small>
                </div>
                <button
                  type="button"
                  className="admin-button admin-button-primary admin-approve-button"
                  onClick={() => handleApproveBooking(booking._id)}
                  disabled={approvingId === booking._id}
                >
                  {approvingId === booking._id ? "Đang duyệt..." : "Duyệt"}
                </button>
              </div>
            ))}
            {!dashboardLoading &&
              (actionRequired.pendingBookings || []).length === 0 && (
                <p className="admin-empty-message">Không có đơn chờ duyệt.</p>
              )}
          </div>
        </article>

        <article className="admin-panel admin-disputes-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>Trận đấu cần phân xử</h2>
              <p>{formatNumber(kpis.disputedMatches)} trận đang tranh chấp</p>
            </div>
            <Link to="/admin/matches" aria-label="Mở quản lý trận đấu">
              <ArrowUpRight aria-hidden="true" />
            </Link>
          </div>
          <div className="admin-action-list">
            {(actionRequired.disputedMatches || []).map((match) => (
              <div className="admin-action-item" key={match._id}>
                <div className="admin-action-copy">
                  <strong>
                    {match.teamAId?.name || "Đội A"} vs{" "}
                    {match.teamBId?.name || "Đội B"}
                  </strong>
                  <span>
                    {match.courtId?.name ||
                      match.location ||
                      "Chưa có địa điểm"}{" "}
                    · {formatDateTime(match.startTime)}
                  </span>
                  <small>{getMatchScore(match)}</small>
                </div>
                <Link
                  className="admin-button admin-button-secondary"
                  to={`/admin/matches?matchId=${match._id}`}
                >
                  Xử lý
                </Link>
              </div>
            ))}
            {!dashboardLoading &&
              (actionRequired.disputedMatches || []).length === 0 && (
                <p className="admin-empty-message">
                  Không có trận cần phân xử.
                </p>
              )}
          </div>
        </article>
      </div>
    </section>
  );
};

export default AdminDashboardPage;
