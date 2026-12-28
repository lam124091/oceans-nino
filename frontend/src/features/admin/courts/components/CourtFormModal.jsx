// giao diện modal thêm/chỉnh sửa sân
import { AlertTriangle, X } from "lucide-react";

import "../styles/court-form-modal.css";
import "../styles/courts-shared.css";

// component React có thể viết bằng function hoặc arrow function.
// default chỉ có nghĩa file xuất một component chính.
// API có nhiều hàm thì named exports hợp lý hơn.
export default function CourtFormModal({
  open,
  editingCourt,
  form,
  formError,
  saving,
  onClose,
  onSubmit,
  onUpdateField,
  onUpdateImageUrl,
  onAddImageRow,
  onRemoveImageRow,
}) {
  if (!open) return null;

  const handleClose = () => {
    if (!saving) onClose();
  };

  return (
    <div className="ac-modal-overlay" onClick={handleClose}>
      <div
        className="ac-modal"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ac-modal-head">
          <h2>{editingCourt ? "Chỉnh sửa sân bóng" : "Thêm sân bóng mới"}</h2>
          <button
            type="button"
            className="ac-close-btn"
            onClick={handleClose}
            aria-label="Đóng"
          >
            <X size={18} />
          </button>
        </div>

        <form
          id="court-form"
          onSubmit={onSubmit}
          className="ac-modal-body ac-form-modal-body"
        >
          {formError && (
            <div className="ac-form-error">
              <AlertTriangle size={16} />
              <span>{formError}</span>
            </div>
          )}

          <div className="ac-form-grid">
            <label className="ac-field ac-span-2">
              <span>Tên sân *</span>
              <input
                type="text"
                maxLength={150}
                placeholder="VD: Sân Bóng Rổ Rạch Miễu - Sân 1 (5x5)"
                value={form.name}
                onChange={(e) => onUpdateField("name", e.target.value)}
                required
              />
            </label>

            <label className="ac-field">
              <span>Khu vực *</span>
              <select
                value={form.region}
                onChange={(e) => onUpdateField("region", e.target.value)}
              >
                <option value="SOUTH">Miền Nam</option>
                <option value="CENTRAL">Miền Trung</option>
                <option value="NORTH">Miền Bắc</option>
              </select>
            </label>

            <label className="ac-field">
              <span>Trạng thái</span>
              <select
                value={form.status}
                onChange={(e) => onUpdateField("status", e.target.value)}
              >
                <option value="AVAILABLE">Đang mở</option>
                <option value="MAINTENANCE">Bảo trì</option>
                <option value="INACTIVE">Đã ngưng</option>
              </select>
            </label>

            <label className="ac-field">
              <span>Loại sân *</span>
              <select
                value={form.courtType}
                onChange={(e) => onUpdateField("courtType", e.target.value)}
              >
                <option value="5x5">5x5</option>
                <option value="3x3">3x3</option>
              </select>
            </label>

            <label className="ac-field">
              <span>Môi trường *</span>
              <select
                value={form.environment}
                onChange={(e) => onUpdateField("environment", e.target.value)}
              >
                <option value="OUTDOOR">Ngoài trời</option>
                <option value="INDOOR">Trong nhà</option>
              </select>
            </label>

            <label className="ac-field">
              <span>Giá thuê / giờ (VNĐ) *</span>
              <input
                type="number"
                min="0"
                step="10000"
                placeholder="200000"
                value={form.pricePerHour}
                onChange={(e) => onUpdateField("pricePerHour", e.target.value)}
                required
              />
            </label>

            <div className="ac-field ac-time-pair">
              <span>Giờ mở – đóng cửa *</span>
              <div>
                <input
                  type="time"
                  value={form.openTime}
                  onChange={(e) => onUpdateField("openTime", e.target.value)}
                  required
                />
                <span>→</span>
                <input
                  type="time"
                  value={form.closeTime}
                  onChange={(e) => onUpdateField("closeTime", e.target.value)}
                  required
                />
              </div>
            </div>

            <label className="ac-field ac-span-2">
              <span>Số nhà / Tên đường *</span>
              <input
                type="text"
                maxLength={200}
                placeholder="VD: 1 Hoa Phượng"
                value={form.street}
                onChange={(e) => onUpdateField("street", e.target.value)}
                required
              />
            </label>

            <label className="ac-field">
              <span>Phường / Xã *</span>
              <input
                type="text"
                placeholder="VD: Phường 2"
                value={form.ward}
                onChange={(e) => onUpdateField("ward", e.target.value)}
                required
              />
            </label>

            <label className="ac-field">
              <span>Quận / Huyện / TP trực thuộc *</span>
              <input
                type="text"
                placeholder="VD: Phú Nhuận"
                value={form.city}
                onChange={(e) => onUpdateField("city", e.target.value)}
                required
              />
            </label>

            <label className="ac-field ac-span-2">
              <span>Tỉnh / Thành phố *</span>
              <input
                type="text"
                placeholder="VD: TP.HCM"
                value={form.province}
                onChange={(e) => onUpdateField("province", e.target.value)}
                required
              />
            </label>

            <div className="ac-field ac-span-2">
              <div className="ac-label-row">
                <span>Danh sách URL ảnh (ảnh đầu là thumbnail)</span>
                <button
                  type="button"
                  className="ac-link-btn"
                  onClick={onAddImageRow}
                >
                  + Thêm ảnh
                </button>
              </div>
              <div className="ac-img-list">
                {form.images.map((img, idx) => (
                  <div key={idx} className="ac-img-row">
                    <input
                      type="url"
                      placeholder="https://..."
                      value={img.url}
                      onChange={(e) => onUpdateImageUrl(idx, e.target.value)}
                    />
                    {img.url.trim() && (
                      <img
                        src={img.url}
                        alt=""
                        className="ac-img-mini"
                        onError={(e) => {
                          e.currentTarget.style.visibility = "hidden";
                        }}
                        onLoad={(e) => {
                          e.currentTarget.style.visibility = "visible";
                        }}
                      />
                    )}
                    <button
                      type="button"
                      className="ac-icon-btn is-danger"
                      onClick={() => onRemoveImageRow(idx)}
                      aria-label="Xóa dòng ảnh"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <label className="ac-field ac-span-2">
              <span>Mô tả</span>
              <textarea
                rows={3}
                maxLength={1000}
                placeholder="Mặt sân gỗ/xi măng, có mái che, đèn chiếu sáng, chỗ gửi xe..."
                value={form.description}
                onChange={(e) => onUpdateField("description", e.target.value)}
              />
            </label>
          </div>

        </form>
        <div className="ac-modal-foot">
          <button
            type="button"
            className="ac-btn ac-btn-ghost"
            onClick={handleClose}
            disabled={saving}
          >
            Hủy
          </button>
          <button
            type="submit"
            form="court-form"
            className="ac-btn ac-btn-primary"
            disabled={saving}
          >
            {saving
              ? "Đang lưu..."
              : editingCourt
                ? "Lưu thay đổi"
                : "Tạo sân mới"}
          </button>
        </div>
      </div>
    </div>
  );
}
