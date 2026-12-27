import mongoose from "mongoose";

import {
  POST_TYPES,
  POST_VISIBILITIES,
  REVIEW_STATUSES,
} from "../constants/enums.js";
import mediaItemSchema from "./schemas/media-item.schema.js";

const postSchema = new mongoose.Schema(
  {
    // Người đăng bài (ref Player)
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Player",
      required: true,
    },

    // Gộp 1 collection Post duy nhất, phân loại bằng postType (phục vụ tab lọc ở /community)
    // - TEAM: bài nội bộ thường ngày của đội (thông báo, ảnh sinh hoạt, chia sẻ...) không gắn Practice/Match
    //         mặc định visibility = "TEAM"; khi author/Captain bật "PUBLIC" sẽ hiện ở tab "Bài đội" trên /community
    // - ACTIVITY: Moments / ảnh kỷ niệm & highlight sau khi buổi tập hoặc trận đã xong
    // - PRACTICE_INVITE: bài kêu gọi tìm người tập (tạo khi tick checkbox đăng kèm lúc mở Practice PUBLIC)
    // - MATCH_CHALLENGE: bài kêu gọi tìm đối (tạo khi tick checkbox đăng kèm lúc mở MatchRequest PUBLIC)
    // - PERSONAL: để sẵn mở rộng bài cá nhân sau này
    postType: {
      type: String,
      enum: POST_TYPES,
      required: true,
    },

    // Phạm vi hiển thị:
    // - Mặc định "TEAM" để bài nội bộ/moments không tự lộ ra ngoài khi quên truyền field
    // - Khi tick checkbox đăng kèm kèo PUBLIC -> Service truyền rõ visibility: "PUBLIC"
    // - FRIENDS & PRIVATE dành cho bài PERSONAL mở rộng sau
    visibility: {
      type: String,
      enum: POST_VISIBILITIES,
      default: "TEAM",
      required: true,
    },

    // Nội dung / caption bài viết (Service kiểm tra: phải có ít nhất content hoặc media)
    content: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },

    media: {
      type: [mediaItemSchema],
      default: [],
    },

    // --- Khóa ngoại liên kết về dữ liệu gốc (SSOT: không copy trạng thái kèo sang Post) ---
    // - TEAM: bắt buộc teamId
    // - PRACTICE_INVITE: bắt buộc practiceId (nên gắn kèm teamId để hiện luôn ở tab Posts của đội)
    // - MATCH_CHALLENGE: bắt buộc matchRequestId (nên gắn kèm teamId để hiện luôn ở tab Posts của đội)
    // - ACTIVITY: bắt buộc practiceId hoặc matchId (gắn kèm teamId để hiện ở tab Posts của đội)
    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
      default: null,
    },
    practiceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Practice",
      default: null,
    },
    matchRequestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MatchRequest",
      default: null,
    },
    matchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Match",
      default: null,
    },

    // --- Bộ đếm cache giúp load feed nhanh (dữ liệu gốc nằm ở PostLike & PostComment) ---
    likeCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    commentCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Xóa mềm bài viết (KHÔNG dùng status này để lưu trạng thái còn slot / đã đóng / đã hủy của kèo)
    status: {
      type: String,
      enum: REVIEW_STATUSES,
      default: "ACTIVE",
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

// Kiểm tra ràng buộc giữa postType, visibility và khóa ngoại khi gọi .create() / .save()
// Cho phép bật/tắt visibility TEAM <-> PUBLIC (để author/Captain đẩy bài lên /community hoặc ẩn lại)
// Lưu ý: khi update bằng findByIdAndUpdate, tầng Service cần tự validate hoặc ưu tiên dùng findById -> save()
postSchema.pre("validate", function () {
  if (this.postType === "TEAM") {
    if (!this.teamId) {
      this.invalidate("teamId", "TEAM post requires teamId");
    }
    if (!["TEAM", "PUBLIC"].includes(this.visibility)) {
      this.invalidate(
        "visibility",
        "TEAM post visibility must be TEAM or PUBLIC",
      );
    }
  }

  if (this.postType === "PRACTICE_INVITE") {
    if (!this.practiceId) {
      this.invalidate("practiceId", "PRACTICE_INVITE post requires practiceId");
    }
    if (!["TEAM", "PUBLIC"].includes(this.visibility)) {
      this.invalidate(
        "visibility",
        "PRACTICE_INVITE visibility must be TEAM or PUBLIC",
      );
    }
    if (this.visibility === "TEAM" && !this.teamId) {
      this.invalidate("teamId", "TEAM-visible PRACTICE_INVITE requires teamId");
    }
  }

  if (this.postType === "MATCH_CHALLENGE") {
    if (!this.matchRequestId) {
      this.invalidate(
        "matchRequestId",
        "MATCH_CHALLENGE post requires matchRequestId",
      );
    }
    if (!["TEAM", "PUBLIC"].includes(this.visibility)) {
      this.invalidate(
        "visibility",
        "MATCH_CHALLENGE visibility must be TEAM or PUBLIC",
      );
    }
    if (this.visibility === "TEAM" && !this.teamId) {
      this.invalidate("teamId", "TEAM-visible MATCH_CHALLENGE requires teamId");
    }
  }

  if (this.postType === "ACTIVITY") {
    if (!this.practiceId && !this.matchId) {
      this.invalidate(
        "practiceId",
        "ACTIVITY post requires practiceId or matchId",
      );
    }
    if (!["TEAM", "PUBLIC"].includes(this.visibility)) {
      this.invalidate(
        "visibility",
        "ACTIVITY post visibility must be TEAM or PUBLIC",
      );
    }
    if (this.visibility === "TEAM" && !this.teamId) {
      this.invalidate("teamId", "TEAM-visible ACTIVITY requires teamId");
    }
  }
});

// --- Indexes ---
// 1. Feed /community (tab "Tất cả" và các tab lọc theo postType + band Moments cuối Home)
postSchema.index({ status: 1, visibility: 1, createdAt: -1 });
postSchema.index({ status: 1, visibility: 1, postType: 1, createdAt: -1 });

// 2. Tab Posts trong trang Team:
//    - Thành viên xem cả TEAM & PUBLIC
//    - Người ngoài chỉ xem PUBLIC
//    - Lọc theo postType trong trang Team (nếu cần)
postSchema.index({ teamId: 1, status: 1, createdAt: -1 });
postSchema.index({ teamId: 1, status: 1, visibility: 1, createdAt: -1 });
postSchema.index({ teamId: 1, status: 1, postType: 1, createdAt: -1 });

// 3. Trang cá nhân của người chơi
postSchema.index({ authorId: 1, status: 1, createdAt: -1 });

// 4. Khối Moments trong trang chi tiết Practice / Match
postSchema.index({ practiceId: 1, postType: 1, status: 1, createdAt: -1 });
postSchema.index({ matchId: 1, postType: 1, status: 1, createdAt: -1 });

// 5. Chống tạo trùng bài kêu gọi ACTIVE cho cùng 1 Practice hoặc MatchRequest
//    (Dùng partialFilterExpression thay cho sparse + default: null để tránh lỗi E11000;
//     vẫn cho phép nhiều bài ACTIVITY cùng trỏ về 1 practiceId sau khi tập xong)
postSchema.index(
  { practiceId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: "ACTIVE",
      postType: "PRACTICE_INVITE",
      practiceId: { $type: "objectId" },
    },
  },
);

postSchema.index(
  { matchRequestId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: "ACTIVE",
      postType: "MATCH_CHALLENGE",
      matchRequestId: { $type: "objectId" },
    },
  },
);

const Post = mongoose.model("Post", postSchema);
export default Post;
