import { useState } from "react";
import {
  ArrowRight,
  Calendar,
  FileText,
  Globe,
  Heart,
  Lock,
  MessageCircle,
  Trophy,
} from "lucide-react";
import { Link } from "react-router-dom";

import {
  formatRelativeTime,
  getInitials,
  getLogoUrl,
  POST_TYPE_META,
} from "../utils/teamHelpers";

const POST_FILTERS = [
  { key: "ALL", label: "Tất cả" },
  { key: "ACTIVITY", label: "Hoạt động" },
  { key: "TEAM", label: "Nội bộ đội" },
  { key: "INVITE", label: "Kêu gọi" },
];

export default function TeamPostsTab({
  posts = [],
  loading = false,
  error = "",
  isMember = false,
  apiReady = true,
}) {
  const [filter, setFilter] = useState("ALL");

  // Lớp bảo vệ kép ở FE: người ngoài chỉ xem được bài PUBLIC
  const scopedPosts = isMember
    ? posts
    : posts.filter((p) => p.visibility === "PUBLIC");

  const filteredPosts = scopedPosts.filter((p) => {
    if (filter === "ALL") return true;
    if (filter === "ACTIVITY") return p.postType === "ACTIVITY";
    if (filter === "TEAM")
      return p.postType === "TEAM" || p.visibility === "TEAM";
    if (filter === "INVITE") {
      return ["PRACTICE_INVITE", "MATCH_CHALLENGE"].includes(p.postType);
    }
    return true;
  });

  if (loading) {
    return <div className="tm-skel-panel" />;
  }

  return (
    <section className="tm-panel">
      <div className="tm-panel__head">
        <div>
          <span className="tm-panel__eyebrow">Cộng đồng đội bóng</span>
          <h2 className="tm-panel__title">Bài viết ({scopedPosts.length})</h2>
        </div>

        {isMember && scopedPosts.length > 0 && (
          <div className="tm-pill-group">
            {POST_FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                className={`tm-pill ${filter === f.key ? "is-active" : ""}`}
                onClick={() => setFilter(f.key)}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {!apiReady ? (
        <div className="tm-empty">
          <div className="tm-empty__icon">
            <FileText size={20} />
          </div>
          <p className="tm-empty__title">Tab bài viết đang sẵn sàng kết nối</p>
          <p className="tm-empty__desc">
            Gắn hàm <code>teamApi.getTeamPosts</code> để hiển thị bài đăng,
            khoảnh khắc sau buổi tập và kèo đấu của đội.
          </p>
        </div>
      ) : error ? (
        <div className="tm-empty">
          <p className="tm-empty__title">Không tải được bài viết</p>
          <p className="tm-empty__desc">{error}</p>
        </div>
      ) : filteredPosts.length === 0 ? (
        <div className="tm-empty">
          <div className="tm-empty__icon">
            <FileText size={20} />
          </div>
          <p className="tm-empty__title">Chưa có bài viết nào</p>
          <p className="tm-empty__desc">
            {isMember
              ? "Khoảnh khắc sau buổi tập, trận đấu và thông báo đội sẽ hiển thị tại đây."
              : "Đội bóng chưa có bài viết công khai nào."}
          </p>
        </div>
      ) : (
        <div className="tm-post-list">
          {filteredPosts.map((post) => {
            const authorUser =
              post.authorId?.userId || post.author?.userId || post.author || {};
            const authorName =
              authorUser.name || post.authorId?.name || "Thành viên";
            const authorAvatar = getLogoUrl(
              authorUser.avatar || post.authorId?.avatar,
            );
            const typeMeta = POST_TYPE_META[post.postType] || {
              label: "Bài viết",
              cls: "is-neutral",
            };
            const isPublic = post.visibility === "PUBLIC";
            const mediaList = Array.isArray(post.media)
              ? post.media
              : Array.isArray(post.images)
                ? post.images
                : [];

            const refPracticeId = post.practiceId?._id || post.practiceId;
            const refMatchId = post.matchId?._id || post.matchId;
            const refReqId = post.matchRequestId?._id || post.matchRequestId;

            return (
              <article key={post._id} className="tm-post-card">
                <div className="tm-post-card__head">
                  <div className="tm-post-author">
                    <div className="tm-avatar">
                      {authorAvatar ? (
                        <img src={authorAvatar} alt={authorName} />
                      ) : (
                        getInitials(authorName)
                      )}
                    </div>
                    <div>
                      <span className="tm-post-author__name">{authorName}</span>
                      <span className="tm-post-author__time">
                        {formatRelativeTime(post.createdAt)}
                      </span>
                    </div>
                  </div>

                  <div className="tm-post-card__badges">
                    <span className={`tm-badge ${typeMeta.cls}`}>
                      {typeMeta.label}
                    </span>
                    <span
                      className={`tm-badge ${isPublic ? "is-sky" : "is-neutral"}`}
                    >
                      {isPublic ? <Globe size={11} /> : <Lock size={11} />}
                      {isPublic ? "Công khai" : "Nội bộ"}
                    </span>
                  </div>
                </div>

                {(post.content || post.caption) && (
                  <p className="tm-post-card__body">
                    {post.content || post.caption}
                  </p>
                )}

                {refPracticeId && isMember && (
                  <Link
                    to={`/practices/${refPracticeId}`}
                    className="tm-post-ref-link"
                  >
                    <Calendar size={13} />
                    <span>
                      {post.practiceId?.title || "Xem buổi tập gắn kèm"}
                    </span>
                  </Link>
                )}

                {refMatchId && (
                  <Link
                    to={`/matches/${refMatchId}`}
                    className="tm-post-ref-link"
                  >
                    <Trophy size={13} />
                    <span>Xem trận đấu gắn kèm</span>
                  </Link>
                )}

                {!refMatchId && refReqId && (
                  <Link
                    to={`/match-requests/${refReqId}`}
                    className="tm-post-ref-link"
                  >
                    <Trophy size={13} />
                    <span>Xem kèo đấu gắn kèm</span>
                  </Link>
                )}

                {mediaList.length > 0 && (
                  <div className="tm-post-media">
                    {mediaList.slice(0, 4).map((item, idx) => {
                      const url = typeof item === "string" ? item : item?.url;
                      if (!url) return null;
                      return (
                        <img
                          key={`${url}-${idx}`}
                          src={url}
                          alt={`Ảnh bài viết ${idx + 1}`}
                        />
                      );
                    })}
                  </div>
                )}

                <div className="tm-post-card__foot">
                  <div className="tm-post-stats">
                    <span className="tm-post-stat">
                      <Heart size={14} />
                      {post.likeCount ?? post.likesCount ?? 0}
                    </span>
                    <span className="tm-post-stat">
                      <MessageCircle size={14} />
                      {post.commentCount ?? post.commentsCount ?? 0}
                    </span>
                  </div>

                  <Link to={`/posts/${post._id}`} className="tm-matchup-cta">
                    <span>Xem chi tiết</span>
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
