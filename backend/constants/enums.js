export const ACCOUNT_STATUSES = ["pending", "active", "suspended", "banned"];

export const ROLE_SCOPE = {
  SYSTEM: "SYSTEM",
  TEAM: "TEAM",
};
export const ROLE_SCOPES = Object.values(ROLE_SCOPE);
export const SYSTEM_ROLE_CODES = {
  PLAYER: "PLAYER",
  ADMIN: "ADMIN",
  ORGANIZER: "ORGANIZER",
};
export const TEAM_ROLE_CODES = {
  CAPTAIN: "TEAM_CAPTAIN",
  MEMBER: "TEAM_MEMBER",
};

export const USER_GENDERS = ["MALE", "FEMALE", "OTHER"];
export const PLAYER_POSITIONS = ["PG", "SG", "SF", "PF", "C"];
export const PLAYER_SKILL_LEVELS = ["NEWBIE", "CASUAL", "SEMI_PRO", "PRO"];

export const COURT_REGIONS = ["NORTH", "CENTRAL", "SOUTH"];
export const COURT_ENVIRONMENTS = ["INDOOR", "OUTDOOR"];
export const MATCH_FORMATS = ["3x3", "5x5"];
export const COURT_STATUSES = ["AVAILABLE", "MAINTENANCE", "INACTIVE"];

export const BOOKING_TYPES = ["CASUAL", "PRACTICE", "MATCH"];
// export const BOOKING_STATUSES = [
//   "PENDING_APPROVAL",
//   "PENDING_PAYMENT",
//   "CONFIRMED",
//   "CANCELLED",
//   "EXPIRED",
// ];
export const BOOKING_STATUSES = ["PENDING_APPROVAL", "CONFIRMED", "CANCELLED"];
export const ACTIVE_BOOKING_STATUSES = ["PENDING_APPROVAL", "CONFIRMED"];
export const PAYMENT_TYPES = ["FULL", "DEPOSIT", "REMAINING"];
export const PAYMENT_METHODS = ["VNPAY", "MOMO", "COD"];
export const PAYMENT_STATUSES = [
  "PENDING",
  "PAID",
  "FAILED",
  "REFUNDED",
  "CANCELLED",
];

export const REVIEW_STATUSES = ["ACTIVE", "DELETED"];
export const MEDIA_TYPES = ["IMAGE", "VIDEO"];
export const GEOJSON_TYPES = ["Point"];

export const TEAM_STATUSES = ["ACTIVE", "DISBANDED"];
export const TEAM_REQUEST_TYPES = ["JOIN_REQUEST", "INVITE"];
export const TEAM_REQUEST_STATUSES = [
  "PENDING",
  "ACCEPTED",
  "REJECTED",
  "CANCELLED",
];
export const MATCH_REGISTRATION_TYPES = ["INVITED", "APPLIED"];
export const MATCH_REGISTRATION_STATUSES = [
  "INVITED",
  "JOINED",
  "CONFIRMED",
  "DECLINED",
  "NOT_SELECTED",
  "CANCELLED",
];
export const SKILL_LEVELS = ["BEGINNER", "AMATEUR", "INTERMEDIATE", "ADVANCED"];
export const MATCH_STATUSES = [
  "SCHEDULED", // Đã chốt trận, chưa diễn ra
  "AWAITING_CONFIRMATION", // Đã diễn ra, đang chờ đội A hoặc đội B submit kết quả
  "COMPLETED", // Đã diễn ra, cả 2 đội submit kết quả khớp nhau và admin đã xác nhận
  "DISPUTED", // Đã diễn ra, 2 đội submit kết quả khác nhau và admin đang xử lý
  "CANCELLED", // Đã hủy nếu 1 trong 2 đội hủy trận hoặc admin hủy trận hoặc admin xử lý tranh chấp không thành công
];
export const MATCH_REQUEST_VISIBILITIES = ["DIRECT", "PUBLIC"];
export const MATCH_REQUEST_STATUSES = [
  "OPEN", // Đang chờ đội được mời đồng ý/đang mở nhận các đội khác đăng ký
  "MATCHED", // Đã tìm được đối và tạo thành công Match — kết thúc nhiệm vụ tại đây
  "EXPIRED", // Hết hạn nhận đăng ký / hết hạn lời mời nhưng vẫn k ai tham gia
  "CANCELLED", // Người tạo hủy kèo trước khi tìm được đối thủ (khi đã tạo lời mời/tạo bài đăng ký -> đang OPEN)
];

export const POST_TYPES = [
  "TEAM",
  "ACTIVITY",
  "PRACTICE_INVITE",
  "MATCH_CHALLENGE",
  "PERSONAL",
];
export const POST_VISIBILITIES = ["PUBLIC", "TEAM", "FRIENDS", "PRIVATE"];
export const PRACTICE_VISIBILITIES = ["TEAM_ONLY", "PUBLIC"];
export const PRACTICE_STATUSES = ["SCHEDULED", "COMPLETED", "CANCELLED"];
export const PRACTICE_PARTICIPANT_TYPES = ["TEAM_MEMBER", "GUEST"];
export const PRACTICE_PARTICIPANT_STATUSES = ["JOINED", "DECLINED"];
export const WISHLIST_ITEM_TYPES = ["COURT", "TEAM", "POST"];
export const DISCOUNT_TYPES = ["PERCENT", "FIXED"];

export const NOTIFICATION_TYPES = [
  "TEAM_JOIN_REQUEST_RECEIVED",
  "TEAM_JOIN_ACCEPTED",
  "TEAM_JOIN_REJECTED",
  "TEAM_INVITE_RECEIVED",
  "TEAM_MEMBER_KICKED",
  "TEAM_CAPTAIN_TRANSFERRED",
  "TEAM_DISBANDED",
  "PRACTICE_UPCOMING",
  "PRACTICE_MIN_PLAYERS_REACHED",
  "PRACTICE_CANCELLED",
  "MATCH_INVITE_RECEIVED",
  "MATCH_REGISTRATION_RECEIVED",
  "MATCH_CONFIRMED",
  "MATCH_UPCOMING",
  "MATCH_CANCELLED",
  "MATCH_RESULT_SUBMITTED",
  "MATCH_DISPUTED",
  "BOOKING_PENDING_APPROVAL",
  "BOOKING_APPROVED",
  "BOOKING_CONFIRMED",
  "BOOKING_CANCELLED",
  "BOOKING_EXPIRED",
  "POST_LIKED",
  "POST_COMMENTED",
  "COMMENT_REPLIED",
  "COMMENT_LIKED",
  "SYSTEM",
];
export const NOTIFICATION_TARGET_TYPES = [
  "TEAM",
  "TEAM_REQUEST",
  "PRACTICE",
  "MATCH_REQUEST",
  "MATCH",
  "BOOKING",
  "POST",
  "COMMENT",
  "SYSTEM",
];
