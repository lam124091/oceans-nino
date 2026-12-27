import { useEffect, useRef, useState } from "react";

import AppFooter from "../../../components/AppFooter";
import AppHeader from "../../../components/AppHeader";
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

  const showToast = (msg) => {
    setToastMsg(msg);
    setToastOpen(true);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastOpen(false), 2400);
  };

  useEffect(() => {
    return () => clearTimeout(toastTimerRef.current);
  }, []);

  return (
    <div className="home-page">
      <AppHeader onAction={showToast} />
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
