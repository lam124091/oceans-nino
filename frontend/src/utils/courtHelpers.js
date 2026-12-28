// Chứa toàn bộ constants, hàm format và hàm tạo form rỗng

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

export const STATUS_TABS = [
  { value: "", label: "Đang mở & Bảo trì" },
  { value: "AVAILABLE", label: "Đang mở" },
  { value: "MAINTENANCE", label: "Bảo trì" },
  { value: "INACTIVE", label: "Đã ngưng" },
];

export const createEmptyForm = () => ({
  name: "",
  region: "SOUTH",
  environment: "OUTDOOR",
  courtType: "5x5",
  pricePerHour: "",
  status: "AVAILABLE",
  openTime: "06:00",
  closeTime: "22:00",
  street: "",
  ward: "",
  city: "",
  province: "",
  description: "",
  images: [{ url: "", publicId: null }],
});

export const formatVnd = (amount) =>
  `${Number(amount || 0).toLocaleString("vi-VN")}₫`;

export const toMinutes = (hhmm) => {
  const [h, m] = String(hhmm || "")
    .split(":")
    .map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return -1;
  return h * 60 + m;
};
