export const SKILL_LEVELS = [
  { value: "BEGINNER", label: "Mới chơi" },
  { value: "AMATEUR", label: "Phong trào" },
  { value: "INTERMEDIATE", label: "Trung bình khá" },
  { value: "ADVANCED", label: "Nâng cao" },
];

export const SKILL_LABEL_MAP = SKILL_LEVELS.reduce((acc, item) => {
  acc[item.value] = item.label;
  return acc;
}, {});

export const MATCH_FORMATS = ["3x3", "5x5"];

export const DETAIL_TABS = [
  { key: "overview", label: "Tổng quan" },
  { key: "members", label: "Thành viên" },
  { key: "schedule", label: "Lịch trình", internalOnly: true },
  { key: "requests", label: "Kèo đấu", internalOnly: true },
  { key: "posts", label: "Bài viết" },
];

export const PRACTICE_STATUS_META = {
  SCHEDULED: { label: "Sắp diễn ra", cls: "is-sky" },
  COMPLETED: { label: "Đã hoàn thành", cls: "is-green" },
  CANCELLED: { label: "Đã hủy", cls: "is-danger" },
};

export const MATCH_STATUS_META = {
  SCHEDULED: { label: "Đã chốt lịch", cls: "is-sky" },
  AWAITING_CONFIRMATION: { label: "Chờ xác nhận", cls: "is-amber" },
  COMPLETED: { label: "Đã kết thúc", cls: "is-green" },
  DISPUTED: { label: "Tranh chấp", cls: "is-amber" },
  CANCELLED: { label: "Đã hủy", cls: "is-danger" },
};

export const MATCH_REQ_STATUS_META = {
  OPEN: { label: "Đang mở", cls: "is-sky" },
  MATCHED: { label: "Đã chốt trận", cls: "is-green" },
  EXPIRED: { label: "Hết hạn", cls: "is-neutral" },
  CANCELLED: { label: "Đã hủy", cls: "is-danger" },
  INVITED: { label: "Đang chờ trả lời", cls: "is-amber" },
  JOINED: { label: "Đã đăng ký", cls: "is-sky" },
  CONFIRMED: { label: "Đã chốt", cls: "is-green" },
  DECLINED: { label: "Đã từ chối", cls: "is-danger" },
  NOT_SELECTED: { label: "Không được chọn", cls: "is-neutral" },
};

export const POST_TYPE_META = {
  ACTIVITY: { label: "Hoạt động", cls: "is-green" },
  TEAM: { label: "Bài đội", cls: "is-sky" },
  PRACTICE_INVITE: { label: "Tìm người tập", cls: "is-amber" },
  MATCH_CHALLENGE: { label: "Tìm đối", cls: "is-navy" },
};

export const getLogoUrl = (logo) => {
  if (!logo) return "";
  return typeof logo === "string" ? logo : logo.url || "";
};

export const getInitials = (name = "") => {
  const words = String(name).trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "T";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
};

export const formatArea = (area) => {
  if (!area) return "Chưa cập nhật khu vực";
  if (typeof area === "string") return area;
  if (typeof area === "object") {
    return (
      [area.district, area.city, area.province].filter(Boolean).join(", ") ||
      "Chưa cập nhật khu vực"
    );
  }
  return "Chưa cập nhật khu vực";
};

export const formatDateTimeRange = (startIso, endIso) => {
  const start = new Date(startIso);
  const end = new Date(endIso);
  if (Number.isNaN(start.getTime())) return "—";
  const dateStr = start.toLocaleDateString("vi-VN", {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  const sTime = start.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const eTime = Number.isNaN(end.getTime())
    ? ""
    : end.toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      });
  return `${dateStr} · ${sTime}${eTime ? ` – ${eTime}` : ""}`;
};

export const formatTimeRange = (startIso, endIso) => {
  const start = new Date(startIso);
  const end = new Date(endIso);
  if (Number.isNaN(start.getTime())) return "—";
  const sTime = start.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const eTime = Number.isNaN(end.getTime())
    ? ""
    : end.toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      });
  return `${sTime}${eTime ? ` – ${eTime}` : ""}`;
};

export const formatDateParts = (iso) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { day: "--", month: "---" };
  return {
    day: String(d.getDate()).padStart(2, "0"),
    month: `TH${d.getMonth() + 1}`,
  };
};

export const formatRelativeTime = (iso) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const diffMin = Math.floor((Date.now() - d.getTime()) / 60000);
  if (diffMin < 1) return "Vừa xong";
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} giờ trước`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return `${diffDay} ngày trước`;
  return d.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

export const extractPlayerInfo = (playerObj) => {
  const p = playerObj && typeof playerObj === "object" ? playerObj : {};
  const u = p.userId && typeof p.userId === "object" ? p.userId : {};
  return {
    playerId: String(p._id || ""),
    name: u.name || p.name || "Người chơi",
    avatar: getLogoUrl(u.avatar || p.avatar),
    position: [p.primaryPosition, p.secondaryPosition]
      .filter(Boolean)
      .join(" / "),
    skill: SKILL_LABEL_MAP[p.skillLevel] || p.skillLevel || "",
    heightCm: p.heightCm || null,
  };
};

export const readTeamStats = (team) => {
  const s = team?.stats || {};
  const wins = Number(s.wins ?? s.win ?? team?.wins ?? 0) || 0;
  const losses = Number(s.losses ?? s.loss ?? team?.losses ?? 0) || 0;
  const total = Number(s.totalMatches ?? s.matchesPlayed ?? wins + losses) || 0;
  const winRate = total > 0 ? Math.round((wins / total) * 1000) / 10 : 0;
  return { wins, losses, total, winRate };
};

export const readTeamRank = (team) => {
  const raw = team?.rank ?? team?.stats?.rank ?? null;
  const num = Number(raw);
  return Number.isInteger(num) && num > 0 ? num : null;
};

export const readTeamMemberCount = (team, fallback = 0) => {
  const count =
    team?.memberCount ??
    team?.membersCount ??
    (Array.isArray(team?.members) ? team.members.length : null);
  return count === null || count === undefined ? fallback : Number(count) || 0;
};

export const readMatchScore = (match) => {
  const r = match?.result || {};
  const scoreA = r.finalTeamAScore ?? r.finalScoreA ?? null;
  const scoreB = r.finalTeamBScore ?? r.finalScoreB ?? null;
  return { scoreA, scoreB, hasScore: scoreA !== null && scoreB !== null };
};

export const pickNextPractice = (practices = []) => {
  const now = Date.now();
  return (
    practices
      .filter((p) => {
        if (p.status !== "SCHEDULED") return false;
        const t = new Date(p.endTime || p.startTime).getTime();
        return Number.isNaN(t) ? true : t >= now;
      })
      .sort((a, b) => new Date(a.startTime) - new Date(b.startTime))[0] || null
  );
};

export const pickNextMatch = (matches = []) => {
  const now = Date.now();
  return (
    matches
      .filter((m) => {
        if (!["SCHEDULED", "AWAITING_CONFIRMATION"].includes(m.status)) {
          return false;
        }
        const t = new Date(m.endTime || m.startTime).getTime();
        return Number.isNaN(t) ? true : t >= now;
      })
      .sort((a, b) => new Date(a.startTime) - new Date(b.startTime))[0] || null
  );
};

export const getCompletedMatches = (matches = []) =>
  matches
    .filter((m) => m.status === "COMPLETED")
    .sort(
      (a, b) =>
        new Date(b.endTime || b.startTime) - new Date(a.endTime || a.startTime),
    );

export const toIsoFromLocal = (val) => {
  if (!val) return "";
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString();
};
