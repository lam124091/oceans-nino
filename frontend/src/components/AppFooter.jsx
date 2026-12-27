import "./AppFooter.css";

export default function AppFooter({ onAction }) {
  const handleInfo = (e, message) => {
    e.preventDefault();
    if (onAction) onAction(message);
  };

  return (
    <footer className="home-footer">
      <div className="home-footer-container">
        <div className="home-footer-grid">
          <div>
            <div className="home-footer-brand">Ocean's Nino</div>
            <p className="home-footer-desc">
              Nền tảng đặt sân bóng rổ trực tuyến, quản lý đội bóng, tìm kèo
              giao hữu và kết nối cộng đồng người chơi tại Việt Nam.
            </p>
          </div>
          <div>
            <h4>Khám phá</h4>
            <div className="home-footer-links">
              <a href="#featured">Sân bóng</a>
              <a href="#hot-deals">Tìm kèo</a>
              <a href="#regions">Đội bóng</a>
              <a href="#flash-sales">Cộng đồng</a>
            </div>
          </div>
          <div>
            <h4>Hỗ trợ</h4>
            <div className="home-footer-links">
              <a
                href="#"
                onClick={(e) => handleInfo(e, "Chính sách cọc & hoàn hủy")}
              >
                Chính sách cọc 30%
              </a>
              <a href="#" onClick={(e) => handleInfo(e, "Hướng dẫn đặt sân")}>
                Hướng dẫn đặt sân
              </a>
              <a href="#" onClick={(e) => handleInfo(e, "Điều khoản sử dụng")}>
                Điều khoản sử dụng
              </a>
            </div>
          </div>
          <div>
            <h4>Liên hệ</h4>
            <div className="home-footer-links">
              <a href="mailto:hello@oceansnino.vn">hello@oceansnino.vn</a>
              <span>Hotline: 0909 123 456</span>
              <span>Quận 1, TP. Hồ Chí Minh</span>
            </div>
          </div>
        </div>
        <div className="home-footer-bottom">
          <span>© 2026 Ocean's Nino Basketball Platform.</span>
          <span>Tiểu luận chuyên ngành CNPM</span>
        </div>
      </div>
    </footer>
  );
}
