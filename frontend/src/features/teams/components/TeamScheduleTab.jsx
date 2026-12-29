import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

import {
  formatDateTimeRange,
  MATCH_STATUS_META,
  PRACTICE_STATUS_META,
} from "../utils/teamHelpers";

const FILTER_OPTIONS = [
  { key: "ALL", label: "Tất cả" },
  { key: "PRACTICE", label: "Buổi tập" },
  { key: "MATCH", label: "Trận đấu" },
];

export default function TeamScheduleTab({
  practices,
  matches,
  isCaptain,
  onOpenCreatePractice,
  onOpenCreateMatchReq,
}) {
  const [filter, setFilter] = useState("ALL");
  const [now] = useState(() => Date.now());

  const items = useMemo(() => {
    const mappedPractices = (practices || []).map((p) => ({
      kind: "PRACTICE",
      id: p._id,
      startTime: p.startTime,
      endTime: p.endTime,
      status: p.status,
      raw: p,
    }));
    const mappedMatches = (matches || []).map((m) => ({
      kind: "MATCH",
      id: m._id,
      startTime: m.startTime,
      endTime: m.endTime,
      status: m.status,
      raw: m,
    }));

    const merged = [...mappedPractices, ...mappedMatches].filter((item) =>
      filter === "ALL" ? true : item.kind === filter,
    );

    // Ưu tiên sự kiện SCHEDULED sắp diễn ra lên trên (gần nhất trước), sự kiện cũ xuống dưới
    return merged.sort((a, b) => {
      const aTime = new Date(a.startTime).getTime() || 0;
      const bTime = new Date(b.startTime).getTime() || 0;
      const aUpcoming = a.status === "SCHEDULED" && aTime >= now;
      const bUpcoming = b.status === "SCHEDULED" && bTime >= now;
      if (aUpcoming && !bUpcoming) return -1;
      if (!aUpcoming && bUpcoming) return 1;
      return aUpcoming ? aTime - bTime : bTime - aTime;
    });
  }, [practices, matches, filter, now]);

  return (
    <section className="tm-panel">
      <div className="tm-panel__head">
        <div className="tm-pill-group">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setFilter(opt.key)}
              className={`tm-pill ${filter === opt.key ? "is-active" : ""}`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {isCaptain && (
          <div className="tm-btn-row">
            <button
              type="button"
              className="tm-btn tm-btn-sm tm-btn-ghost"
              onClick={onOpenCreatePractice}
            >
              + Tạo buổi tập
            </button>
            <button
              type="button"
              className="tm-btn tm-btn-sm tm-btn-primary"
              onClick={onOpenCreateMatchReq}
            >
              + Tạo kèo đấu
            </button>
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <p className="tm-muted">Chưa có buổi tập hoặc trận đấu nào.</p>
      ) : (
        <div className="tm-list">
          {items.map((item) => {
            if (item.kind === "PRACTICE") {
              const p = item.raw;
              const meta = PRACTICE_STATUS_META[p.status] || {
                label: p.status,
                cls: "is-neutral",
              };
              return (
                <Link
                  key={`p-${p._id}`}
                  to={`/practices/${p._id}`}
                  className="tm-sched-card is-practice"
                >
                  <div className="tm-sched-card__left">
                    <div className="tm-sched-card__badges">
                      <span className="tm-badge is-sky">Buổi tập</span>
                      <span className="tm-badge is-neutral">
                        {p.visibility === "PUBLIC"
                          ? "Mở tuyển ngoài"
                          : "Nội bộ"}
                      </span>
                      <span className={`tm-badge ${meta.cls}`}>
                        {meta.label}
                      </span>
                    </div>
                    <strong className="tm-sched-card__title">{p.title}</strong>
                    <p className="tm-sched-card__meta">
                      {formatDateTimeRange(p.startTime, p.endTime)} ·{" "}
                      {p.courtId?.name || p.location || "Chưa chốt sân"}
                    </p>
                  </div>
                  <span className="tm-sched-card__cta">Chi tiết →</span>
                </Link>
              );
            }

            const m = item.raw;
            const meta = MATCH_STATUS_META[m.status] || {
              label: m.status,
              cls: "is-neutral",
            };
            const nameA = m.teamAId?.name || "Đội A";
            const nameB = m.teamBId?.name || "Đội B";

            return (
              <Link
                key={`m-${m._id}`}
                to={`/matches/${m._id}`}
                className="tm-sched-card is-match"
              >
                <div className="tm-sched-card__left">
                  <div className="tm-sched-card__badges">
                    <span className="tm-badge is-navy">
                      Trận đấu · {m.matchFormat || "5x5"}
                    </span>
                    <span className={`tm-badge ${meta.cls}`}>{meta.label}</span>
                  </div>
                  <strong className="tm-sched-card__title">
                    {nameA} vs {nameB}
                  </strong>
                  <p className="tm-sched-card__meta">
                    {formatDateTimeRange(m.startTime, m.endTime)} ·{" "}
                    {m.courtId?.name || m.location || "Chưa chốt sân"}
                  </p>
                </div>
                <span className="tm-sched-card__cta">Xem trận →</span>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
