import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import AppFooter from "../../../components/AppFooter";
import AppHeader from "../../../components/AppHeader";
import { useAuthStore } from "../../auth/store/authStore.js";
import CommunitySection from "../components/sections/CommunitySection";
import CourtDiscoverySection from "../components/sections/CourtDiscoverySection";
import DealsSection from "../components/sections/DealsSection";
import FeaturedPlayersSection from "../components/sections/FeaturedPlayersSection";
import HeroSearchSection from "../components/sections/HeroSearchSection";
import OpenSessionsSection from "../components/sections/OpenSessionsSection";
import PlayerPromoSection from "../components/sections/PlayerPromoSection";
import TeamsSection from "../components/sections/TeamsSection";

import "./HomePage.css";

export default function HomePage() {
  const [toastMsg, setToastMsg] = useState("");
  const [toastOpen, setToastOpen] = useState(false);
  const toastTimerRef = useRef(null);
  const navigate = useNavigate();
  const account = useAuthStore((state) => state.account);
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const logOut = useAuthStore((state) => state.logOut);

  const showToast = (msg) => {
    setToastMsg(msg);
    setToastOpen(true);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastOpen(false), 2400);
  };

  const handleLogout = async () => {
    try {
      // Chỉ chuyển về trang đăng nhập sau khi API đã xóa phiên và authStore đã clear user.
      await logOut();
      navigate("/log-in", { replace: true });
    } catch (error) {
      showToast(
        error.response?.data?.message || error.message || "Đăng xuất thất bại",
      );
    }
  };

  useEffect(() => {
    return () => clearTimeout(toastTimerRef.current);
  }, []);

  return (
    <div className="home-page">
      <AppHeader
        user={{
          name: user?.name || "Người chơi",
          email: account?.email || "",
          role: account?.roleId?.code === "ADMIN" ? "Admin" : "Player",
        }}
        isAuthenticated={isAuthenticated}
        onLogout={handleLogout}
        onAction={showToast}
      />
      <main>
        {/* ===== THANH SEARCH (TRÊN BANNER) + HERO BANNER ===== */}
        <HeroSearchSection onAction={showToast} />

        {/* ===== THANH TÓM TẮT PLAYER (chỉ hiện khi đã đăng nhập) ===== */}
        {/* ===== DẢI 4 BANNER ƯU ĐÃI ===== */}
        <PlayerPromoSection onAction={showToast} />

        {/* ===== SECTION 5-1: FLASH SALES ===== */}
        {/* ===== SECTION 3-2: HOT DEALS ===== */}
        <DealsSection onAction={showToast} />

        {/* ===== SECTION 4-2: SÂN BÓNG NỔI BẬT ===== */}
        {/* ===== SECTION BTN: BẮC – TRUNG – NAM ===== */}
        <CourtDiscoverySection onAction={showToast} />

        {/* ===== SECTION BUỔI TẬP & KÈO ĐANG MỞ ===== */}
        <OpenSessionsSection onAction={showToast} />

        {/* ===== SECTION ĐỘI BÓNG (1 BLOCK - 2 TAB) ===== */}
        {/* ===== SECTION BẢNG XẾP HẠNG TOP 5 ĐỘI ===== */}
        <TeamsSection onAction={showToast} />

        {/* ===== SECTION CẦU THỦ NỔI BẬT ===== */}
        <FeaturedPlayersSection onAction={showToast} />

        {/* ===== SECTION HOẠT ĐỘNG CỘNG ĐỒNG (TIN TỨC) ===== */}
        <CommunitySection onAction={showToast} />
      </main>
      <AppFooter onAction={showToast} />
      <div className={`home-toast ${toastOpen ? "is-show" : ""}`}>
        {toastMsg}
      </div>
    </div>
  );
}
