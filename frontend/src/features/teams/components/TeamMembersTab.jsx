import { extractPlayerInfo, getInitials } from "../utils/teamHelpers";

export default function TeamMembersTab({
  members,
  requests,
  myPlayerId,
  isCaptain,
  actionLoading,
  onOpenInvite,
  onRemoveMember,
  onRespondRequest,
}) {
  const pendingRequests = (requests || []).filter(
    (r) => r.status === "PENDING",
  );

  return (
    <div className="tm-stack">
      <section className="tm-panel">
        <div className="tm-panel__head">
          <h3 className="tm-panel__title">Thành viên đội ({members.length})</h3>
          {isCaptain && (
            <button
              type="button"
              className="tm-btn tm-btn-sm tm-btn-primary"
              onClick={onOpenInvite}
            >
              + Mời người chơi
            </button>
          )}
        </div>

        {members.length === 0 ? (
          <p className="tm-muted">Chưa có thành viên nào.</p>
        ) : (
          <div className="tm-member-grid">
            {members.map((m) => {
              const info = extractPlayerInfo(m.playerId);
              const roleCode = m.roleId?.code || "";
              const isCap = roleCode === "TEAM_CAPTAIN";
              const isMe =
                Boolean(myPlayerId) &&
                String(info.playerId) === String(myPlayerId);

              return (
                <div key={m._id || info.playerId} className="tm-member-card">
                  <div className="tm-avatar">
                    {info.avatar ? (
                      <img src={info.avatar} alt={info.name} />
                    ) : (
                      getInitials(info.name)
                    )}
                  </div>

                  <div className="tm-member-card__info">
                    <div className="tm-member-card__name-row">
                      <strong>{info.name}</strong>
                      {isMe && <span className="tm-tag-me">Bạn</span>}
                    </div>
                    <p className="tm-member-card__sub">
                      {[
                        info.position || "Đa năng",
                        info.skill,
                        info.heightCm ? `${info.heightCm} cm` : "",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>

                  <div className="tm-member-card__right">
                    <span
                      className={`tm-badge ${isCap ? "is-amber" : "is-neutral"}`}
                    >
                      {isCap ? "Đội trưởng" : "Thành viên"}
                    </span>
                    {isCaptain && !isCap && (
                      <button
                        type="button"
                        className="tm-text-danger-btn"
                        disabled={actionLoading}
                        onClick={() => onRemoveMember(info.playerId, info.name)}
                      >
                        Xóa
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {isCaptain && (
        <section className="tm-panel">
          <h3 className="tm-panel__title">
            Đơn xin vào &amp; Lời mời đang chờ ({pendingRequests.length})
          </h3>

          {pendingRequests.length === 0 ? (
            <p className="tm-muted">
              Không có yêu cầu hoặc lời mời nào đang chờ xử lý.
            </p>
          ) : (
            <div className="tm-list">
              {pendingRequests.map((req) => {
                const info = extractPlayerInfo(req.playerId);
                const isJoinReq = req.type === "JOIN_REQUEST";

                return (
                  <div key={req._id} className="tm-req-row">
                    <div className="tm-req-row__main">
                      <div className="tm-req-row__top">
                        <strong>{info.name}</strong>
                        <span
                          className={`tm-badge ${
                            isJoinReq ? "is-sky" : "is-neutral"
                          }`}
                        >
                          {isJoinReq ? "Xin gia nhập" : "Đội đã mời"}
                        </span>
                      </div>
                      <p className="tm-member-card__sub">
                        {[info.position, info.skill]
                          .filter(Boolean)
                          .join(" · ") || "Người chơi tự do"}
                      </p>
                      {req.message && (
                        <p className="tm-req-msg">“{req.message}”</p>
                      )}
                    </div>

                    <div className="tm-btn-row">
                      {isJoinReq ? (
                        <>
                          <button
                            type="button"
                            className="tm-btn tm-btn-sm tm-btn-primary"
                            disabled={actionLoading}
                            onClick={() => onRespondRequest(req._id, "ACCEPT")}
                          >
                            Duyệt
                          </button>
                          <button
                            type="button"
                            className="tm-btn tm-btn-sm tm-btn-danger-outline"
                            disabled={actionLoading}
                            onClick={() => onRespondRequest(req._id, "REJECT")}
                          >
                            Từ chối
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="tm-btn tm-btn-sm tm-btn-ghost"
                          disabled={actionLoading}
                          onClick={() => onRespondRequest(req._id, "CANCEL")}
                        >
                          Hủy lời mời
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
