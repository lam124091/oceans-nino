import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  CalendarDays,
  ChevronRight,
  Home,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Tags,
  Trophy,
  UsersRound,
  X,
} from "lucide-react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";

import { useAuthStore } from "../../auth/store/authStore.js";
import { getDashboardStats } from "../api/adminApi.js";

import "../styles/admin.css";

const ADMIN_NAV_ITEMS = [
  { label: "Dashboard", path: "/admin", icon: LayoutDashboard, end: true },
  { label: "Quản lý sân", path: "/admin/courts", icon: MapPin },
  { label: "Khuyến mãi", path: "/admin/promotions", icon: Tags },
  {
    label: "Đặt sân",
    path: "/admin/bookings",
    icon: CalendarDays,
    badgeKey: "pendingBookings",
  },
  {
    label: "Người chơi",
    path: "/admin/players",
    icon: UsersRound,
  },
  { label: "Đội bóng", path: "/admin/teams", icon: UsersRound },
  {
    label: "Trận đấu",
    path: "/admin/matches",
    icon: Trophy,
    badgeKey: "disputedMatches",
  },
];

const getErrorMessage = (error) =>
  error.response?.data?.message || error.message || "Không tải được dữ liệu.";

const AdminLayout = () => {
  const account = useAuthStore((state) => state.account);
  const user = useAuthStore((state) => state.user);
  const logOut = useAuthStore((state) => state.logOut);
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dashboardData, setDashboardData] = useState(null);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState("");
  const [logoutError, setLogoutError] = useState("");

  const refreshDashboard = useCallback(async (params = {}) => {
    setDashboardLoading(true);
    setDashboardError("");

    try {
      const data = await getDashboardStats(params);
      setDashboardData(data);
      return data;
    } catch (error) {
      setDashboardError(getErrorMessage(error));
      return null;
    } finally {
      setDashboardLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    // Chặn callback cũ cập nhật state nếu người dùng rời Admin trước khi request xong.
    getDashboardStats()
      .then((data) => {
        if (isMounted) setDashboardData(data);
      })
      .catch((error) => {
        if (isMounted) setDashboardError(getErrorMessage(error));
      })
      .finally(() => {
        if (isMounted) setDashboardLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleLogout = async () => {
    setLogoutError("");
    try {
      await logOut();
      navigate("/log-in", { replace: true });
    } catch (error) {
      setLogoutError(getErrorMessage(error));
    }
  };

  const activeNavItem =
    ADMIN_NAV_ITEMS.find(
      (item) =>
        location.pathname === item.path ||
        (!item.end && location.pathname.startsWith(`${item.path}/`)),
    ) || ADMIN_NAV_ITEMS[0];
  const userLabel = user?.name || account?.email || "Admin";

  return (
    <div className="admin-shell">
      {sidebarOpen && (
        <button
          type="button"
          className="admin-sidebar-backdrop"
          aria-label="Đóng menu"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`admin-sidebar ${sidebarOpen ? "is-open" : ""}`}>
        <Link
          className="admin-brand"
          to="/admin"
          onClick={() => setSidebarOpen(false)}
        >
          <span className="admin-brand-icon">
            <Activity aria-hidden="true" />
          </span>
          <span>
            <strong>Ocean&apos;s Nino</strong>
            <small>ADMIN CONSOLE</small>
          </span>
        </Link>

        <div className="admin-sidebar-label">WORKSPACE</div>
        <nav className="admin-sidebar-nav" aria-label="Điều hướng Admin">
          {ADMIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const badgeCount = item.badgeKey
              ? dashboardData?.kpis?.[item.badgeKey] || 0
              : 0;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `admin-nav-link ${isActive ? "is-active" : ""}`
                }
              >
                <Icon className="admin-nav-icon" aria-hidden="true" />
                <span>{item.label}</span>
                {badgeCount > 0 && (
                  <span className="admin-nav-badge">{badgeCount}</span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="admin-sidebar-bottom">
          <Link
            className="admin-nav-link"
            to="/"
            onClick={() => setSidebarOpen(false)}
          >
            <Home className="admin-nav-icon" aria-hidden="true" />
            <span>Về trang chính</span>
          </Link>
          <button
            type="button"
            className="admin-nav-link admin-logout"
            onClick={handleLogout}
          >
            <LogOut className="admin-nav-icon" aria-hidden="true" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <button
            type="button"
            className="admin-mobile-menu"
            aria-label={sidebarOpen ? "Đóng menu" : "Mở menu"}
            aria-expanded={sidebarOpen}
            onClick={() => setSidebarOpen((open) => !open)}
          >
            {sidebarOpen ? <X /> : <Menu />}
          </button>
          <div className="admin-breadcrumb">
            <span>Admin</span>
            <ChevronRight aria-hidden="true" />
            <strong>{activeNavItem.label}</strong>
          </div>
          <div className="admin-user">
            <span className="admin-user-avatar">
              {userLabel.charAt(0).toUpperCase()}
            </span>
            <span className="admin-user-copy">
              <strong>{userLabel}</strong>
              <small>Administrator</small>
            </span>
          </div>
        </header>

        {logoutError && (
          <div className="admin-global-error" role="alert">
            {logoutError}
          </div>
        )}

        <main className="admin-content">
          <Outlet
            context={{
              dashboardData,
              dashboardLoading,
              dashboardError,
              refreshDashboard,
            }}
          />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
