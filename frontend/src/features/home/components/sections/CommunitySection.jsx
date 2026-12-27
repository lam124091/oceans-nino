import { COMMUNITY_POSTS } from "../../data/mockHomeData";

import "../../styles/Community.css";

export default function CommunitySection({ onAction }) {
  // ===== SECTION HOẠT ĐỘNG CỘNG ĐỒNG (TIN TỨC) =====
  return (
    <section className="home-community-section" id="community">
      <div className="home-container">
        <div className="home-community-layout">
          <div className="home-community-intro">
            <h2>Hoạt động cộng đồng</h2>
            <p>
              Khoảnh khắc, bài đăng và highlight sau các buổi tập, trận đấu.
            </p>
            <a
              href="#community"
              className="home-see-all"
              onClick={(e) => {
                e.preventDefault();
                onAction("Mở trang Cộng đồng (/community)");
              }}
            >
              Xem tất cả →
            </a>
          </div>

          <div className="home-community-grid">
            {COMMUNITY_POSTS.map((post) => (
              <article
                key={post.id}
                className="home-post-card"
                onClick={() => onAction(`Mở bài viết: ${post.title}`)}
              >
                <div className="home-post-img-wrap">
                  <img
                    className="home-post-img"
                    src={post.img}
                    alt={post.alt}
                    loading="lazy"
                  />
                </div>

                <div className="home-post-body">
                  <div className="home-post-meta">
                    {post.date} · {post.category}
                  </div>
                  <h3 className="home-post-title">{post.title}</h3>
                  <p className="home-post-excerpt">{post.excerpt}</p>
                  <div className="home-post-footer">
                    <span>Thích ({post.likes})</span>
                    <span>Bình luận ({post.comments})</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
