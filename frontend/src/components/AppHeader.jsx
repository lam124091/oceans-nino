import { useEffect, useRef, useState } from "react";
import {
  Basketball,
  CalendarDays,
  ClipboardList,
  LogOut,
  Settings,
  UserRound,
} from "lucide-react";

import "./AppHeader.css";

const NAV_ITEMS = [
  { key: "home", label: "Trang chủ", href: "#" },
  { key: "courts", label: "Sân bóng", href: "#featured" },
  { key: "teams", label: "Đội bóng", href: "#regions" },
  { key: "matches", label: "Tìm kèo", href: "#hot-deals" },
  { key: "community", label: "Cộng đồng", href: "#flash-sales" },
];

export default function AppHeader({
  user = { name: "cap3", email: "qhq13838@zefvo.com", role: "Player" },
  isAuthenticated = true,
  activeNavKey = "home",
  onLogin,
  onRegister,
  onLogout,
  onAction,
}) {
  const [activeKey, setActiveKey] = useState(activeNavKey);
  const [openPopover, setOpenPopover] = useState(null); // "notif" | "profile" | null
  const [notifCount, setNotifCount] = useState(3);
  const headerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (headerRef.current && !headerRef.current.contains(event.target)) {
        setOpenPopover(null);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  const togglePopover = (name, event) => {
    event.stopPropagation();
    setOpenPopover((prev) => (prev === name ? null : name));
  };

  const handleAction = (message) => {
    setOpenPopover(null);
    if (onAction) onAction(message);
  };

  const handleClearNotif = () => {
    setNotifCount(0);
    if (onAction) onAction("Đã đánh dấu tất cả thông báo là đã đọc");
  };

  const avatarLetter = user?.name?.charAt(0)?.toUpperCase() || "U";

  return (
    <header className="home-header" ref={headerRef}>
      <div className="home-header-inner">
        <a
          href="#"
          className="home-logo"
          onClick={(e) => {
            e.preventDefault();
            setActiveKey("home");
            handleAction("Đang ở Trang chủ Ocean's Nino");
          }}
        >
          <span className="home-logo-icon" aria-hidden="true">
            <Basketball className="home-logo-ball" />
          </span>
          Ocean's Nino
        </a>

        <nav className="home-nav" aria-label="Điều hướng chính">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.key}
              href={item.href}
              className={`home-nav-link ${activeKey === item.key ? "is-active" : ""}`}
              onClick={(e) => {
                if (item.href === "#") e.preventDefault();
                setActiveKey(item.key);
              }}
            >
              {item.label}
            </a>
          ))}
        </nav>

        {isAuthenticated ? (
          <div className="home-header-right">
            <button
              type="button"
              className="home-icon-btn"
              title="Sân yêu thích (Wishlist)"
              onClick={() =>
                handleAction("Mở danh sách sân yêu thích (Wishlist)")
              }
            >
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
            </button>

            <div className="home-notif-wrap">
              <button
                type="button"
                className="home-icon-btn"
                title="Thông báo"
                onClick={(e) => togglePopover("notif", e)}
              >
                <svg
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
                {notifCount > 0 && (
                  <span className="home-badge-count">{notifCount}</span>
                )}
              </button>

              <div
                className={`home-popover home-notif-popover ${
                  openPopover === "notif" ? "is-open" : ""
                }`}
              >
                <div className="home-notif-title">
                  <span>Thông báo</span>
                  <button
                    type="button"
                    className="home-notif-clear"
                    onClick={handleClearNotif}
                  >
                    Đã đọc hết
                  </button>
                </div>
                <div className="home-notif-item">
                  <span className="home-notif-dot" />
                  <div>
                    Buổi tập tối Thứ 5 đã đủ <strong>6/6 người</strong> — đặt
                    sân thôi!
                    <span className="home-notif-time">5 phút trước</span>
                  </div>
                </div>
                <div className="home-notif-item">
                  <span className="home-notif-dot" />
                  <div>
                    Đơn đặt sân <strong>#BK4F2A</strong> đã được xác nhận.
                    <span className="home-notif-time">1 giờ trước</span>
                  </div>
                </div>
                <div className="home-notif-item">
                  <span className="home-notif-dot" />
                  <div>
                    Đội <strong>Saigon Ballers</strong> vừa mời đội bạn giao hữu
                    5×5.
                    <span className="home-notif-time">3 giờ trước</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="home-profile-wrap">
              <button
                type="button"
                className="home-profile-btn"
                onClick={(e) => togglePopover("profile", e)}
              >
                <span className="home-avatar-sq">{avatarLetter}</span>
                <span className="home-profile-text">
                  <span
                    className="home-profile-name"
                    style={{ display: "block" }}
                  >
                    {user.name}
                  </span>
                  <span
                    className="home-profile-role"
                    style={{ display: "block" }}
                  >
                    {user.role}
                  </span>
                </span>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#64748b"
                  strokeWidth="2"
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>

              <div
                className={`home-popover ${
                  openPopover === "profile" ? "is-open" : ""
                }`}
              >
                <div className="home-popover-head">
                  <span
                    className="home-avatar-sq"
                    style={{ width: 38, height: 38, fontSize: 16 }}
                  >
                    {avatarLetter}
                  </span>
                  <div>
                    <div className="home-profile-name" style={{ fontSize: 14 }}>
                      {user.name}
                    </div>
                    <div className="home-popover-email">{user.email}</div>
                  </div>
                </div>
                <div className="home-popover-sep" />
                <button
                  type="button"
                  className="home-menu-item"
                  onClick={() => handleAction("Mở trang My Profile")}
                >
                  <span className="home-menu-item-left">
                    <UserRound className="home-menu-icon" aria-hidden="true" />
                    My Profile
                  </span>
                </button>
                <button
                  type="button"
                  className="home-menu-item"
                  onClick={() => handleAction("Mở trang My Team")}
                >
                  <span className="home-menu-item-left">
                    <Basketball className="home-menu-icon" aria-hidden="true" />
                    My Team
                  </span>
                </button>
                <button
                  type="button"
                  className="home-menu-item"
                  onClick={() => handleAction("Mở trang My Bookings")}
                >
                  <span className="home-menu-item-left">
                    <ClipboardList
                      className="home-menu-icon"
                      aria-hidden="true"
                    />
                    My Bookings
                  </span>
                  <span className="home-menu-hint">Gợi ý</span>
                </button>
                <button
                  type="button"
                  className="home-menu-item"
                  onClick={() => handleAction("Mở trang My Matches")}
                >
                  <span className="home-menu-item-left">
                    <CalendarDays
                      className="home-menu-icon"
                      aria-hidden="true"
                    />
                    My Matches
                  </span>
                </button>
                <button
                  type="button"
                  className="home-menu-item"
                  onClick={() => handleAction("Mở trang Settings")}
                >
                  <span className="home-menu-item-left">
                    <Settings className="home-menu-icon" aria-hidden="true" />
                    Settings
                  </span>
                </button>
                <div className="home-popover-sep" />
                <button
                  type="button"
                  className="home-menu-item is-danger"
                  onClick={() => {
                    setOpenPopover(null);
                    if (onLogout) onLogout();
                  }}
                >
                  <span className="home-menu-item-left">
                    <LogOut className="home-menu-icon" aria-hidden="true" />
                    Logout
                  </span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="home-auth-guest">
            <button
              type="button"
              className="home-city-chip"
              onClick={() => handleAction("Đổi nhanh khu vực mặc định: TP.HCM")}
            >
              TP.HCM ▾
            </button>
            <button type="button" className="home-btn-login" onClick={onLogin}>
              Đăng nhập
            </button>
            <button
              type="button"
              className="home-btn-register"
              onClick={onRegister}
            >
              Đăng ký
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
