export const REGION_LABELS = {
  NORTH: "Miền Bắc",
  CENTRAL: "Miền Trung",
  SOUTH: "Miền Nam",
};

export const ENV_LABELS = {
  INDOOR: "Trong nhà",
  OUTDOOR: "Ngoài trời",
};

export const STATUS_META = {
  AVAILABLE: { label: "Đang mở", cls: "is-available" },
  MAINTENANCE: { label: "Bảo trì", cls: "is-maintenance" },
  INACTIVE: { label: "Đã ngưng", cls: "is-inactive" },
};

export const formatVnd = (amount) =>
  `${Number(amount || 0).toLocaleString("vi-VN")}₫`;

export const toMinutes = (hhmm) => {
  const match = String(hhmm || "")
    .trim()
    .match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return -1;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (
    hours < 0 ||
    hours > 24 ||
    minutes < 0 ||
    minutes > 59 ||
    (hours === 24 && minutes > 0)
  ) {
    return -1;
  }
  return hours * 60 + minutes;
};
