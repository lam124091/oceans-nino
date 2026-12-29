import { toMinutes } from "../../../utils/courtShared";

export const FALLBACK_COURT_IMAGE =
  "https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=1400&q=80";

export const DEFAULT_PLAYERS_BY_COURT_TYPE = {
  "3x3": 6,
  "5x5": 10,
};

export const MAX_PLAYERS_BY_COURT_TYPE = {
  "3x3": 12,
  "5x5": 20,
};

export const MIN_PLAYERS = 2;

export const BOOKING_TYPE_OPTIONS = [
  { value: "CASUAL", label: "Chơi tự do" },
  { value: "PRACTICE", label: "Buổi tập" },
  { value: "MATCH", label: "Trận đấu" },
];

export const getDateKeyWithOffset = (offsetDays = 0) => {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + offsetDays);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const getTodayDateKey = () => getDateKeyWithOffset(0);

export const formatMinutesToHHMM = (totalMinutes) => {
  const safe = Math.max(0, Math.min(24 * 60, Math.round(totalMinutes)));
  const h = String(Math.floor(safe / 60)).padStart(2, "0");
  const m = String(safe % 60).padStart(2, "0");
  return `${h}:${m}`;
};

export const formatDateVi = (value) => {
  if (!value) return "";
  const str = String(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const [y, m, d] = str.split("-");
    return `${d}/${m}/${y}`;
  }
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return str;
  return parsed.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

export const normalizeCourtImages = (images = []) => {
  if (!Array.isArray(images)) return [];
  const seen = new Set();
  const result = [];
  images.forEach((item) => {
    const url =
      typeof item === "string" ? item.trim() : String(item?.url || "").trim();
    if (url && !seen.has(url)) {
      seen.add(url);
      result.push(url);
    }
  });
  return result;
};

export const formatFullAddress = (address = {}) =>
  [address.street, address.ward, address.city, address.province]
    .map((part) => String(part || "").trim())
    .filter(Boolean)
    .join(", ");

export const buildGoogleMapsUrl = (court) => {
  const coords = court?.location?.coordinates;
  if (Array.isArray(coords) && coords.length === 2) {
    const [lng, lat] = coords;
    if (Number.isFinite(Number(lat)) && Number.isFinite(Number(lng))) {
      return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
    }
  }
  const query = [court?.name, formatFullAddress(court?.address)]
    .filter(Boolean)
    .join(" ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
};

const extractSlotMinutes = (raw, dateKey) => {
  if (raw === null || raw === undefined) return -1;
  const str = String(raw).trim();
  if (/^\d{1,2}:\d{2}$/.test(str)) return toMinutes(str);

  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return -1;
  const localKey = `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, "0")}-${String(parsed.getDate()).padStart(2, "0")}`;
  if (dateKey && localKey !== dateKey) {
    return localKey < dateKey ? 0 : 24 * 60;
  }
  return parsed.getHours() * 60 + parsed.getMinutes();
};

export const buildHourlySlots = ({
  openTime = "06:00",
  closeTime = "22:00",
  dateKey = getTodayDateKey(),
  bookedSlots = [],
}) => {
  const openMin = toMinutes(openTime);
  const closeMin = toMinutes(closeTime);
  if (openMin < 0 || closeMin <= openMin) return [];

  const todayKey = getTodayDateKey();
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const isPastDay = dateKey < todayKey;
  const isToday = dateKey === todayKey;

  const ranges = (Array.isArray(bookedSlots) ? bookedSlots : [])
    .map((item) => ({
      startMin: extractSlotMinutes(item?.startTime, dateKey),
      endMin: extractSlotMinutes(item?.endTime, dateKey),
    }))
    .filter((r) => r.startMin >= 0 && r.endMin > r.startMin);

  const slots = [];
  for (let cur = openMin; cur + 60 <= closeMin; cur += 60) {
    const slotEnd = cur + 60;
    const isBooked = ranges.some((r) => r.startMin < slotEnd && r.endMin > cur);
    const isPast = isPastDay || (isToday && cur <= nowMin);

    slots.push({
      startLabel: formatMinutesToHHMM(cur),
      endLabel: formatMinutesToHHMM(slotEnd),
      startMin: cur,
      endMin: slotEnd,
      isBooked,
      isPast,
      isDisabled: isBooked || isPast,
    });
  }
  return slots;
};

export const isRangeBlocked = (slots, startLabel, endLabel) => {
  const startMin = toMinutes(startLabel);
  const endMin = toMinutes(endLabel);
  if (startMin < 0 || endMin <= startMin || !slots.length) return true;

  const covered = slots.filter(
    (slot) => slot.startMin >= startMin && slot.endMin <= endMin,
  );
  if (!covered.length) return true;

  const expectedCount = (endMin - startMin) / 60;
  if (covered.length !== expectedCount) return true;

  return covered.some((slot) => slot.isDisabled);
};

export const getAvailableEndTimes = (slots, startLabel) => {
  const startMin = toMinutes(startLabel);
  if (startMin < 0) return [];
  const startIndex = slots.findIndex(
    (slot) => slot.startMin === startMin && !slot.isDisabled,
  );
  if (startIndex < 0) return [];

  const options = [];
  for (let i = startIndex; i < slots.length; i += 1) {
    if (slots[i].isDisabled) break;
    options.push(slots[i].endLabel);
  }
  return options;
};

export const calculateBookingSummary = ({
  startTime,
  endTime,
  pricePerHour,
}) => {
  const startMin = toMinutes(startTime);
  const endMin = toMinutes(endTime);
  const valid = startMin >= 0 && endMin > startMin;
  const durationHours = valid ? (endMin - startMin) / 60 : 0;
  const unitPrice = Number(pricePerHour || 0);
  return {
    isValid: valid,
    durationHours,
    unitPrice,
    subtotal: durationHours * unitPrice,
  };
};

export const isVideoMedia = (media) => {
  const url = typeof media === "string" ? media : media?.url || "";
  const type = String(media?.type || media?.resourceType || "").toLowerCase();
  if (type === "video" || type.startsWith("video/")) return true;
  return /\.(mp4|webm|ogg|mov|m4v)(\?.*)?$/i.test(url);
};
