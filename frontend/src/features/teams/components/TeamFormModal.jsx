import { useState } from "react";

import { SKILL_LEVELS } from "../utils/teamHelpers";

export default function TeamFormModal({
  initialTeam = null,
  loading = false,
  onSubmit,
  onClose,
}) {
  const isEdit = Boolean(initialTeam);
  const initialArea =
    initialTeam?.area && typeof initialTeam.area === "object"
      ? initialTeam.area
      : {};

  const [form, setForm] = useState({
    name: initialTeam?.name || "",
    city: initialArea.city || "",
    province: initialArea.province || "",
    ward: initialArea.ward || "",
    skillLevel: initialTeam?.skillLevel || "AMATEUR",
    description: initialTeam?.description || "",
    logo:
      typeof initialTeam?.logo === "string"
        ? initialTeam.logo
        : initialTeam?.logo?.url || "",
    isRecruiting: initialTeam?.isRecruiting ?? true,
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;

    const city = form.city.trim();
    const province = form.province.trim();
    const ward = form.ward.trim();
    const hasArea = Boolean(city || province || ward);

    onSubmit({
      name: form.name.trim(),
      area: hasArea ? { province, city, ward } : null,
      skillLevel: form.skillLevel,
      description: form.description.trim(),
      logo: form.logo.trim() || null,
      isRecruiting: Boolean(form.isRecruiting),
    });
  };

  return (
    <div
      className="tm-modal-overlay"
      onClick={(e) => e.target === e.currentTarget && !loading && onClose()}
    >
      <form className="tm-modal" onSubmit={handleSubmit}>
        <div className="tm-modal__head">
          <h3>{isEdit ? "Chỉnh sửa thông tin đội" : "Tạo đội bóng mới"}</h3>
          <button
            type="button"
            className="tm-modal__close"
            disabled={loading}
            onClick={onClose}
            aria-label="Đóng"
          >
            ×
          </button>
        </div>

        <div className="tm-modal__body">
          <div className="tm-field">
            <label className="tm-field__label" htmlFor="tm-name">
              Tên đội *
            </label>
            <input
              id="tm-name"
              className="tm-input"
              required
              maxLength={80}
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Ví dụ: Saigon Hoopers"
            />
          </div>

          <div className="tm-form-row">
            <div className="tm-field">
              <label className="tm-field__label" htmlFor="tm-city">
                Quận / Huyện / TP
              </label>
              <input
                id="tm-city"
                className="tm-input"
                value={form.city}
                onChange={(e) =>
                  setForm((f) => ({ ...f, city: e.target.value }))
                }
                placeholder="Ví dụ: Thủ Đức"
              />
            </div>

            <div className="tm-field">
              <label className="tm-field__label" htmlFor="tm-province">
                Tỉnh / Thành phố
              </label>
              <input
                id="tm-province"
                className="tm-input"
                value={form.province}
                onChange={(e) =>
                  setForm((f) => ({ ...f, province: e.target.value }))
                }
                placeholder="Ví dụ: TP.HCM"
              />
            </div>
          </div>

          <div className="tm-form-row">
            <div className="tm-field">
              <label className="tm-field__label" htmlFor="tm-ward">
                Phường / Xã (tùy chọn)
              </label>
              <input
                id="tm-ward"
                className="tm-input"
                value={form.ward}
                onChange={(e) =>
                  setForm((f) => ({ ...f, ward: e.target.value }))
                }
                placeholder="Ví dụ: Linh Trung"
              />
            </div>

            <div className="tm-field">
              <label className="tm-field__label" htmlFor="tm-skill">
                Trình độ
              </label>
              <select
                id="tm-skill"
                className="tm-select"
                value={form.skillLevel}
                onChange={(e) =>
                  setForm((f) => ({ ...f, skillLevel: e.target.value }))
                }
              >
                {SKILL_LEVELS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="tm-field">
            <label className="tm-field__label" htmlFor="tm-logo">
              Link logo đội (tùy chọn)
            </label>
            <input
              id="tm-logo"
              className="tm-input"
              value={form.logo}
              onChange={(e) => setForm((f) => ({ ...f, logo: e.target.value }))}
              placeholder="https://..."
            />
          </div>

          <div className="tm-field">
            <label className="tm-field__label" htmlFor="tm-desc">
              Giới thiệu đội
            </label>
            <textarea
              id="tm-desc"
              className="tm-textarea"
              rows={3}
              maxLength={500}
              value={form.description}
              onChange={(e) =>
                setForm((f) => ({ ...f, description: e.target.value }))
              }
              placeholder="Lịch sinh hoạt, phong cách chơi, yêu cầu thành viên..."
            />
          </div>

          <label className="tm-checkbox">
            <input
              type="checkbox"
              checked={form.isRecruiting}
              onChange={(e) =>
                setForm((f) => ({ ...f, isRecruiting: e.target.checked }))
              }
            />
            <span>Đang mở tuyển thành viên mới</span>
          </label>

          <div className="tm-modal__foot">
            <button
              type="button"
              className="tm-btn tm-btn-ghost"
              disabled={loading}
              onClick={onClose}
            >
              Hủy
            </button>
            <button
              type="submit"
              className="tm-btn tm-btn-primary"
              disabled={loading}
            >
              {loading
                ? "Đang lưu..."
                : isEdit
                  ? "Lưu thay đổi"
                  : "Tạo đội ngay"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
