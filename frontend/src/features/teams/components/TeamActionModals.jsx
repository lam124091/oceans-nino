import { useState } from "react";

import {
  extractPlayerInfo,
  MATCH_FORMATS,
  SKILL_LEVELS,
  toIsoFromLocal,
} from "../utils/teamHelpers";

function ModalShell({ title, loading, onClose, onSubmit, children }) {
  return (
    <div
      className="tm-modal-overlay"
      onClick={(e) => e.target === e.currentTarget && !loading && onClose()}
    >
      <form className="tm-modal is-sm" onSubmit={onSubmit}>
        <div className="tm-modal__head">
          <h3>{title}</h3>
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
        <div className="tm-modal__body">{children}</div>
      </form>
    </div>
  );
}

export function JoinTeamModal({ teamName, loading, onSubmit, onClose }) {
  const [message, setMessage] = useState("");
  return (
    <ModalShell
      title={`Xin vào đội ${teamName}`}
      loading={loading}
      onClose={onClose}
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(message);
      }}
    >
      <div className="tm-field">
        <label className="tm-field__label" htmlFor="tm-join-msg">
          Lời nhắn gửi đội trưởng (tùy chọn)
        </label>
        <textarea
          id="tm-join-msg"
          className="tm-textarea"
          rows={3}
          maxLength={300}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Ví dụ: Em đánh PG, rảnh tối thứ 3-5-7..."
        />
      </div>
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
          {loading ? "Đang gửi..." : "Gửi yêu cầu"}
        </button>
      </div>
    </ModalShell>
  );
}

export function InvitePlayerModal({ loading, onSubmit, onClose }) {
  const [playerId, setPlayerId] = useState("");
  const [message, setMessage] = useState("");
  return (
    <ModalShell
      title="Mời người chơi tự do"
      loading={loading}
      onClose={onClose}
      onSubmit={(e) => {
        e.preventDefault();
        if (!playerId.trim()) return;
        onSubmit({ playerId, message });
      }}
    >
      <div className="tm-field">
        <label className="tm-field__label" htmlFor="tm-inv-id">
          Player ID *
        </label>
        <input
          id="tm-inv-id"
          className="tm-input"
          required
          value={playerId}
          onChange={(e) => setPlayerId(e.target.value)}
          placeholder="Nhập ObjectId của người chơi"
        />
      </div>
      <div className="tm-field">
        <label className="tm-field__label" htmlFor="tm-inv-msg">
          Lời nhắn (tùy chọn)
        </label>
        <textarea
          id="tm-inv-msg"
          className="tm-textarea"
          rows={3}
          maxLength={300}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Mời bạn gia nhập đội cùng tập luyện..."
        />
      </div>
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
          {loading ? "Đang gửi..." : "Gửi lời mời"}
        </button>
      </div>
    </ModalShell>
  );
}

export function TransferCaptainModal({
  members,
  myPlayerId,
  loading,
  onSubmit,
  onClose,
}) {
  const candidates = (members || [])
    .map((m) => extractPlayerInfo(m.playerId))
    .filter((info) => info.playerId && info.playerId !== String(myPlayerId));
  const [selectedId, setSelectedId] = useState(candidates[0]?.playerId || "");

  return (
    <ModalShell
      title="Chuyển quyền đội trưởng"
      loading={loading}
      onClose={onClose}
      onSubmit={(e) => {
        e.preventDefault();
        if (selectedId) onSubmit(selectedId);
      }}
    >
      <p className="tm-modal__note">
        Sau khi chuyển, bạn trở thành Thành viên thường và có thể rời đội mà
        không cần đăng xuất.
      </p>
      <div className="tm-field">
        <label className="tm-field__label" htmlFor="tm-new-cap">
          Chọn đội trưởng mới
        </label>
        <select
          id="tm-new-cap"
          className="tm-select"
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
        >
          {candidates.map((c) => (
            <option key={c.playerId} value={c.playerId}>
              {c.name} {c.position ? `(${c.position})` : ""}
            </option>
          ))}
        </select>
      </div>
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
          disabled={loading || !selectedId}
        >
          {loading ? "Đang chuyển..." : "Xác nhận chuyển"}
        </button>
      </div>
    </ModalShell>
  );
}

export function CreatePracticeModal({ loading, onSubmit, onClose }) {
  const [form, setForm] = useState({
    title: "",
    location: "",
    startTime: "",
    endTime: "",
    visibility: "TEAM_ONLY",
    minPlayers: 4,
    maxPlayers: "",
    description: "",
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      title: form.title.trim(),
      location: form.location.trim(),
      startTime: toIsoFromLocal(form.startTime),
      endTime: toIsoFromLocal(form.endTime),
      visibility: form.visibility,
      minPlayers: Number(form.minPlayers) || 4,
      maxPlayers: form.maxPlayers === "" ? null : Number(form.maxPlayers),
      description: form.description.trim(),
    });
  };

  return (
    <ModalShell
      title="Tạo buổi tập mới"
      loading={loading}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <div className="tm-field">
        <label className="tm-field__label">Tiêu đề *</label>
        <input
          className="tm-input"
          required
          value={form.title}
          onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
          placeholder="Ví dụ: Tập ném & chạy bài tối Thứ 5"
        />
      </div>
      <div className="tm-field">
        <label className="tm-field__label">Địa điểm *</label>
        <input
          className="tm-input"
          required
          value={form.location}
          onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
          placeholder="Ví dụ: Sân Rạch Miễu, Phú Nhuận"
        />
      </div>
      <div className="tm-form-row">
        <div className="tm-field">
          <label className="tm-field__label">Bắt đầu *</label>
          <input
            type="datetime-local"
            className="tm-input"
            required
            value={form.startTime}
            onChange={(e) =>
              setForm((f) => ({ ...f, startTime: e.target.value }))
            }
          />
        </div>
        <div className="tm-field">
          <label className="tm-field__label">Kết thúc *</label>
          <input
            type="datetime-local"
            className="tm-input"
            required
            value={form.endTime}
            onChange={(e) =>
              setForm((f) => ({ ...f, endTime: e.target.value }))
            }
          />
        </div>
      </div>
      <div className="tm-form-row">
        <div className="tm-field">
          <label className="tm-field__label">Phạm vi</label>
          <select
            className="tm-select"
            value={form.visibility}
            onChange={(e) =>
              setForm((f) => ({ ...f, visibility: e.target.value }))
            }
          >
            <option value="TEAM_ONLY">Nội bộ đội</option>
            <option value="PUBLIC">Công khai (tuyển người ngoài)</option>
          </select>
        </div>
        <div className="tm-field">
          <label className="tm-field__label">Tối thiểu / Tối đa</label>
          <div className="tm-form-row">
            <input
              type="number"
              min={1}
              className="tm-input"
              value={form.minPlayers}
              onChange={(e) =>
                setForm((f) => ({ ...f, minPlayers: e.target.value }))
              }
            />
            <input
              type="number"
              min={1}
              className="tm-input"
              placeholder="∞"
              value={form.maxPlayers}
              onChange={(e) =>
                setForm((f) => ({ ...f, maxPlayers: e.target.value }))
              }
            />
          </div>
        </div>
      </div>
      <div className="tm-field">
        <label className="tm-field__label">Ghi chú</label>
        <textarea
          className="tm-textarea"
          rows={2}
          value={form.description}
          onChange={(e) =>
            setForm((f) => ({ ...f, description: e.target.value }))
          }
        />
      </div>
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
          {loading ? "Đang tạo..." : "Tạo buổi tập"}
        </button>
      </div>
    </ModalShell>
  );
}

export function CreateMatchRequestModal({
  defaultSkill = "AMATEUR",
  loading,
  onSubmit,
  onClose,
}) {
  const [form, setForm] = useState({
    visibility: "PUBLIC",
    invitedTeamId: "",
    matchFormat: "5x5",
    skillLevel: defaultSkill,
    startTime: "",
    endTime: "",
    location: "",
    note: "",
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      visibility: form.visibility,
      matchFormat: form.matchFormat,
      skillLevel: form.skillLevel,
      startTime: toIsoFromLocal(form.startTime),
      endTime: toIsoFromLocal(form.endTime),
      location: form.location.trim(),
      note: form.note.trim(),
    };
    if (form.visibility === "DIRECT") {
      payload.invitedTeamId = form.invitedTeamId.trim();
    }
    onSubmit(payload);
  };

  return (
    <ModalShell
      title="Tạo kèo giao hữu"
      loading={loading}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <div className="tm-form-row">
        <div className="tm-field">
          <label className="tm-field__label">Hình thức kèo</label>
          <select
            className="tm-select"
            value={form.visibility}
            onChange={(e) =>
              setForm((f) => ({ ...f, visibility: e.target.value }))
            }
          >
            <option value="PUBLIC">Công khai (tìm đối)</option>
            <option value="DIRECT">Chỉ định 1 đội</option>
          </select>
        </div>
        <div className="tm-field">
          <label className="tm-field__label">Thể thức</label>
          <select
            className="tm-select"
            value={form.matchFormat}
            onChange={(e) =>
              setForm((f) => ({ ...f, matchFormat: e.target.value }))
            }
          >
            {MATCH_FORMATS.map((fmt) => (
              <option key={fmt} value={fmt}>
                {fmt}
              </option>
            ))}
          </select>
        </div>
      </div>

      {form.visibility === "DIRECT" && (
        <div className="tm-field">
          <label className="tm-field__label">Team ID đối thủ *</label>
          <input
            className="tm-input"
            required
            value={form.invitedTeamId}
            onChange={(e) =>
              setForm((f) => ({ ...f, invitedTeamId: e.target.value }))
            }
            placeholder="Nhập ObjectId của đội muốn mời"
          />
        </div>
      )}

      <div className="tm-form-row">
        <div className="tm-field">
          <label className="tm-field__label">Bắt đầu *</label>
          <input
            type="datetime-local"
            className="tm-input"
            required
            value={form.startTime}
            onChange={(e) =>
              setForm((f) => ({ ...f, startTime: e.target.value }))
            }
          />
        </div>
        <div className="tm-field">
          <label className="tm-field__label">Kết thúc *</label>
          <input
            type="datetime-local"
            className="tm-input"
            required
            value={form.endTime}
            onChange={(e) =>
              setForm((f) => ({ ...f, endTime: e.target.value }))
            }
          />
        </div>
      </div>

      <div className="tm-form-row">
        <div className="tm-field">
          <label className="tm-field__label">Địa điểm *</label>
          <input
            className="tm-input"
            required
            value={form.location}
            onChange={(e) =>
              setForm((f) => ({ ...f, location: e.target.value }))
            }
            placeholder="Tên sân / khu vực"
          />
        </div>
        <div className="tm-field">
          <label className="tm-field__label">Trình độ</label>
          <select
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
        <label className="tm-field__label">Ghi chú</label>
        <textarea
          className="tm-textarea"
          rows={2}
          value={form.note}
          onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
          placeholder="Chia đôi tiền sân, mang áo sáng/tối..."
        />
      </div>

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
          {loading ? "Đang tạo..." : "Đăng kèo đấu"}
        </button>
      </div>
    </ModalShell>
  );
}
