import { Link } from "react-router-dom";

import {
  formatDateTimeRange,
  MATCH_REQ_STATUS_META,
} from "../utils/teamHelpers";

const DIRECTIONS = [
  { key: "HOSTED", label: "Kèo đội tạo" },
  { key: "INVITED", label: "Lời mời nhận được" },
  { key: "APPLIED", label: "Đơn đã nộp" },
];

export default function TeamMatchRequestsTab({
  direction,
  items,
  loading,
  isCaptain,
  actionLoading,
  onChangeDirection,
  onOpenCreateMatchReq,
  onPublish,
  onCancelRequest,
  onRespondReg,
}) {
  return (
    <section className="tm-panel">
      <div className="tm-panel__head">
        <div className="tm-pill-group">
          {DIRECTIONS.map((d) => (
            <button
              key={d.key}
              type="button"
              onClick={() => onChangeDirection(d.key)}
              className={`tm-pill ${direction === d.key ? "is-active" : ""}`}
            >
              {d.label}
            </button>
          ))}
        </div>

        {isCaptain && (
          <button
            type="button"
            className="tm-btn tm-btn-sm tm-btn-primary"
            onClick={onOpenCreateMatchReq}
          >
            + Tạo kèo đấu
          </button>
        )}
      </div>

      {loading ? (
        <p className="tm-muted">Đang tải danh sách kèo đấu...</p>
      ) : items.length === 0 ? (
        <p className="tm-muted">Chưa có kèo đấu nào ở mục này.</p>
      ) : direction === "HOSTED" ? (
        <div className="tm-list">
          {items.map((req) => {
            const stMeta = MATCH_REQ_STATUS_META[req.status] || {
              label: req.status,
              cls: "is-neutral",
            };
            return (
              <div key={req._id} className="tm-req-row">
                <div className="tm-req-row__main">
                  <div className="tm-req-row__top">
                    <strong>
                      Kèo {req.matchFormat || "5x5"} ·{" "}
                      {req.visibility === "PUBLIC" ? "Công khai" : "Chỉ định"}
                    </strong>
                    <span className={`tm-badge ${stMeta.cls}`}>
                      {stMeta.label}
                    </span>
                  </div>
                  <p className="tm-sched-card__meta">
                    {formatDateTimeRange(req.startTime, req.endTime)} ·{" "}
                    {req.courtId?.name || req.location}
                  </p>
                  {req.note && <p className="tm-req-msg">“{req.note}”</p>}
                </div>

                <div className="tm-btn-row">
                  <Link
                    to={`/match-requests/${req._id}`}
                    className="tm-btn tm-btn-sm tm-btn-ghost"
                  >
                    Chi tiết
                  </Link>
                  {isCaptain &&
                    req.status === "OPEN" &&
                    req.visibility === "DIRECT" && (
                      <button
                        type="button"
                        className="tm-btn tm-btn-sm tm-btn-primary"
                        disabled={actionLoading}
                        onClick={() => onPublish(req._id)}
                      >
                        Mở công khai
                      </button>
                    )}
                  {isCaptain && req.status === "OPEN" && (
                    <button
                      type="button"
                      className="tm-btn tm-btn-sm tm-btn-danger-outline"
                      disabled={actionLoading}
                      onClick={() => onCancelRequest(req._id)}
                    >
                      Hủy kèo
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="tm-list">
          {items.map((reg) => {
            const mr = reg.matchRequestId || {};
            const stMeta = MATCH_REQ_STATUS_META[reg.status] || {
              label: reg.status,
              cls: "is-neutral",
            };
            const hostName = mr.teamId?.name || "Đội chủ nhà";

            return (
              <div key={reg._id} className="tm-req-row">
                <div className="tm-req-row__main">
                  <div className="tm-req-row__top">
                    <strong>
                      {hostName} · {mr.matchFormat || "5x5"}
                    </strong>
                    <span className={`tm-badge ${stMeta.cls}`}>
                      {stMeta.label}
                    </span>
                  </div>
                  <p className="tm-sched-card__meta">
                    {formatDateTimeRange(mr.startTime, mr.endTime)} ·{" "}
                    {mr.courtId?.name || mr.location || "—"}
                  </p>
                  {reg.message && <p className="tm-req-msg">“{reg.message}”</p>}
                </div>

                <div className="tm-btn-row">
                  {mr._id && (
                    <Link
                      to={`/match-requests/${mr._id}`}
                      className="tm-btn tm-btn-sm tm-btn-ghost"
                    >
                      Xem kèo
                    </Link>
                  )}
                  {isCaptain &&
                    direction === "INVITED" &&
                    reg.status === "INVITED" && (
                      <>
                        <button
                          type="button"
                          className="tm-btn tm-btn-sm tm-btn-primary"
                          disabled={actionLoading}
                          onClick={() => onRespondReg(reg._id, "ACCEPT")}
                        >
                          Chấp nhận
                        </button>
                        <button
                          type="button"
                          className="tm-btn tm-btn-sm tm-btn-danger-outline"
                          disabled={actionLoading}
                          onClick={() => onRespondReg(reg._id, "DECLINE")}
                        >
                          Từ chối
                        </button>
                      </>
                    )}
                  {isCaptain &&
                    direction === "APPLIED" &&
                    reg.status === "JOINED" && (
                      <button
                        type="button"
                        className="tm-btn tm-btn-sm tm-btn-danger-outline"
                        disabled={actionLoading}
                        onClick={() => onRespondReg(reg._id, "CANCEL")}
                      >
                        Rút đơn
                      </button>
                    )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
