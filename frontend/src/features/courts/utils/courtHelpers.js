export {
  REGION_LABELS,
  ENV_LABELS,
  STATUS_META,
  formatVnd,
  toMinutes,
} from "../../../../utils/courtShared";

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
