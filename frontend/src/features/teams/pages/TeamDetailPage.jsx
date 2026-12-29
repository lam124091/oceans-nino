import { useCallback, useEffect, useRef, useState } from "react";
import { Check, ChevronRight } from "lucide-react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";

import AppHeader from "../../../components/AppHeader";
import { teamApi } from "../api/teamApi";
import {
  CreateMatchRequestModal,
  CreatePracticeModal,
  InvitePlayerModal,
  JoinTeamModal,
  TransferCaptainModal,
} from "../components/TeamActionModals";
import TeamFormModal from "../components/TeamFormModal";
import TeamHeaderCard from "../components/TeamHeaderCard";
import TeamMatchRequestsTab from "../components/TeamMatchRequestsTab";
import TeamMembersTab from "../components/TeamMembersTab";
import TeamOverviewTab from "../components/TeamOverviewTab";
import TeamPostsTab from "../components/TeamPostsTab";
import TeamScheduleTab from "../components/TeamScheduleTab";
import { DETAIL_TABS, extractPlayerInfo } from "../utils/teamHelpers";

import "../styles/team-shared.css";
import "../styles/team-tabs.css";
import "../styles/team-modals.css";
import "./TeamDetailPage.css";

export default function TeamDetailPage() {
  const { teamId } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const rawTab = searchParams.get("tab") || "overview";
  const direction = searchParams.get("direction") || "HOSTED";

  const [refreshTick, setRefreshTick] = useState(0);
  const fetchKey = `${teamId}|${refreshTick}`;

  const [detailState, setDetailState] = useState({
    key: "",
    team: null,
    members: [],
    practices: [],
    matches: [],
    requests: [],
    myPlayerId: "",
    myPendingRequest: null,
    error: "",
  });

  const mrKey = `${teamId}|${direction}|${refreshTick}`;
  const [mrState, setMrState] = useState({ key: "", items: [] });

  const postsKey = `${teamId}|${refreshTick}`;
  const [postsState, setPostsState] = useState({
    key: "",
    items: [],
    apiReady: true,
    error: "",
  });

  const [activeModal, setActiveModal] = useState(null); // edit | join | invite | transfer | practice | matchReq
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const loading = detailState.key !== fetchKey;
  const {
    team,
    members,
    practices,
    matches,
    requests,
    myPlayerId,
    myPendingRequest,
    error,
  } = detailState;

  const captainMember = members.find((m) => m.roleId?.code === "TEAM_CAPTAIN");
  const captainName = captainMember
    ? extractPlayerInfo(captainMember.playerId).name
    : team?.captain?.name || "";

  const myMember = myPlayerId
    ? members.find(
        (m) => String(m.playerId?._id || m.playerId) === String(myPlayerId),
      )
    : null;
  const isMember = Boolean(myMember);
  const isCaptain = myMember?.roleId?.code === "TEAM_CAPTAIN";

  const visibleTabs = DETAIL_TABS.filter((t) => !t.internalOnly || isMember);
  const activeTab = visibleTabs.some((t) => t.key === rawTab)
    ? rawTab
    : "overview";
  const mrLoading =
    activeTab === "requests" && isMember && mrState.key !== mrKey;
  const postsLoading = activeTab === "posts" && postsState.key !== postsKey;

  const showToast = useCallback((type, text) => {
    setToast({ type, text });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 4000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [teamId]);

  const refresh = useCallback(() => setRefreshTick((n) => n + 1), []);

  // Bước 1: tải thông tin công khai + xác định vai trò
  // Bước 2: chỉ tải lịch tập / đơn xin khi đúng quyền; người ngoài chỉ tải trận COMPLETED
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const [teamRes, membersRes, meRes, myReqsRes] = await Promise.all([
          teamApi.getTeamById(teamId),
          teamApi.getTeamMembers(teamId),
          teamApi.getMyPlayerProfile().catch(() => null),
          teamApi
            .getMyTeamRequests({ type: "JOIN_REQUEST", status: "PENDING" })
            .catch(() => null),
        ]);

        if (cancelled) return;

        const memberList = membersRes.members || membersRes.items || [];
        const pid = String(
          meRes?.player?._id || meRes?.data?._id || meRes?._id || "",
        );
        const matchedMember = pid
          ? memberList.find(
              (m) => String(m.playerId?._id || m.playerId) === pid,
            )
          : null;
        const memberFlag = Boolean(matchedMember);
        const capFlag = matchedMember?.roleId?.code === "TEAM_CAPTAIN";

        const [practicesRes, matchesRes, reqRes] = await Promise.all([
          memberFlag
            ? teamApi
                .getTeamPractices(teamId, { limit: 50 })
                .catch(() => ({ items: [] }))
            : Promise.resolve({ items: [] }),
          teamApi
            .getTeamMatches(
              teamId,
              memberFlag ? { limit: 50 } : { status: "COMPLETED", limit: 20 },
            )
            .catch(() => ({ items: [] })),
          capFlag
            ? teamApi
                .getTeamRequests(teamId, { status: "PENDING", limit: 50 })
                .catch(() => ({ items: [] }))
            : Promise.resolve({ items: [] }),
        ]);

        const myPending = (myReqsRes?.items || []).find(
          (r) => String(r.teamId?._id || r.teamId) === String(teamId),
        );

        if (cancelled) return;

        setDetailState({
          key: fetchKey,
          team: teamRes.team || null,
          members: memberList,
          practices: practicesRes.items || practicesRes.practices || [],
          matches: matchesRes.items || matchesRes.matches || [],
          requests: reqRes.items || [],
          myPlayerId: pid,
          myPendingRequest: myPending || null,
          error: "",
        });
      } catch (err) {
        if (cancelled) return;
        setDetailState((prev) => ({
          ...prev,
          key: fetchKey,
          team: null,
          error: err?.message || "Không tải được thông tin đội bóng",
        }));
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [teamId, fetchKey]);

  // Lazy-load tab Kèo đấu (chỉ thành viên)
  useEffect(() => {
    if (loading || activeTab !== "requests" || !isMember) return;
    let cancelled = false;

    teamApi
      .getTeamMatchRequests(teamId, { direction, limit: 30 })
      .then((res) => {
        if (!cancelled) setMrState({ key: mrKey, items: res.items || [] });
      })
      .catch((err) => {
        if (cancelled) return;
        setMrState({ key: mrKey, items: [] });
        showToast("error", err?.message || "Không tải được danh sách kèo đấu");
      });

    return () => {
      cancelled = true;
    };
  }, [loading, activeTab, isMember, teamId, direction, mrKey, showToast]);

  // Lazy-load tab Bài viết (tự guard nếu chưa gắn teamApi.getTeamPosts)
  useEffect(() => {
    if (loading || activeTab !== "posts") return;
    if (typeof teamApi.getTeamPosts !== "function") {
      setPostsState({ key: postsKey, items: [], apiReady: false, error: "" });
      return;
    }

    let cancelled = false;
    teamApi
      .getTeamPosts(
        teamId,
        isMember ? { limit: 30 } : { visibility: "PUBLIC", limit: 30 },
      )
      .then((res) => {
        if (cancelled) return;
        setPostsState({
          key: postsKey,
          items: res.items || res.posts || [],
          apiReady: true,
          error: "",
        });
      })
      .catch((err) => {
        if (cancelled) return;
        setPostsState({
          key: postsKey,
          items: [],
          apiReady: true,
          error: err?.message || "Không thể tải bài viết",
        });
      });

    return () => {
      cancelled = true;
    };
  }, [loading, activeTab, teamId, isMember, postsKey]);

  const setTab = (key) => {
    const next = new URLSearchParams(searchParams);
    next.set("tab", key);
    setSearchParams(next);
  };

  const setDir = (nextDir) => {
    const next = new URLSearchParams(searchParams);
    next.set("tab", "requests");
    next.set("direction", nextDir);
    setSearchParams(next);
  };

  const runAction = async (
    fn,
    successMsg,
    { closeModal = false, after } = {},
  ) => {
    setActionLoading(true);
    try {
      const res = await fn();
      if (closeModal) setActiveModal(null);
      showToast(
        "success",
        typeof successMsg === "function" ? successMsg(res) : successMsg,
      );
      if (after) after(res);
      else refresh();
    } catch (err) {
      showToast("error", err?.message || "Thao tác thất bại");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="tm-page-shell">
        <AppHeader />
        <div className="tm-main">
          <div className="tm-skel-hero" />
          <div className="tm-skel-panel" />
        </div>
      </div>
    );
  }

  if (error || !team) {
    return (
      <div className="tm-page-shell">
        <AppHeader />
        <div className="tm-main">
          <div className="tm-empty">
            <p className="tm-empty__title">
              {error || "Không tìm thấy đội bóng"}
            </p>
            <Link to="/teams" className="tm-btn tm-btn-navy">
              ← Quay lại danh sách đội
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="tm-page">
      <AppHeader />

      <main className="tm-container">
        <nav className="tm-breadcrumb" aria-label="Đường dẫn">
          <Link to="/">Trang chủ</Link>
          <ChevronRight size={14} />
          <Link to="/teams">Đội bóng</Link>
          <ChevronRight size={14} />
          <span className="is-current">{team.name}</span>
        </nav>

        <TeamHeaderCard
          team={team}
          membersCount={members.length}
          captainName={captainName}
          isMember={isMember}
          isCaptain={isCaptain}
          myPendingRequest={myPendingRequest}
          actionLoading={actionLoading}
          onOpenEdit={() => setActiveModal("edit")}
          onOpenJoin={() => setActiveModal("join")}
          onCancelMyRequest={(reqId) =>
            window.confirm("Bạn muốn hủy đơn xin vào đội?") &&
            runAction(
              () => teamApi.respondToTeamRequest(reqId, "CANCEL"),
              "Đã hủy đơn xin vào đội.",
            )
          }
          onLeaveTeam={() =>
            window.confirm("Bạn chắc chắn muốn rời đội bóng này?") &&
            runAction(() => teamApi.leaveTeam(teamId), "Bạn đã rời đội.")
          }
        />

        <nav className="tm-detail-tabs" aria-label="Tab đội bóng">
          {visibleTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setTab(tab.key)}
              className={`tm-detail-tab ${
                activeTab === tab.key ? "is-active" : ""
              }`}
            >
              {tab.label}
              {tab.key === "members" && isCaptain && requests.length > 0 && (
                <span className="tm-tab-dot">{requests.length}</span>
              )}
            </button>
          ))}
        </nav>

        {activeTab === "overview" && (
          <TeamOverviewTab
            team={team}
            membersCount={members.length}
            practices={practices}
            matches={matches}
            isMember={isMember}
            isCaptain={isCaptain}
            actionLoading={actionLoading}
            onOpenTransfer={() => setActiveModal("transfer")}
            onDisbandTeam={() =>
              window.confirm(
                "Giải tán đội sẽ không thể hoàn tác. Bạn chắc chắn chứ?",
              ) &&
              runAction(
                () => teamApi.disbandTeam(teamId),
                "Đã giải tán đội bóng.",
                { after: () => navigate("/teams") },
              )
            }
            onOpenCreatePractice={() => setActiveModal("practice")}
            onOpenCreateMatchReq={() => setActiveModal("matchReq")}
          />
        )}

        {activeTab === "members" && (
          <TeamMembersTab
            members={members}
            requests={requests}
            myPlayerId={myPlayerId}
            isCaptain={isCaptain}
            actionLoading={actionLoading}
            onOpenInvite={() => setActiveModal("invite")}
            onRemoveMember={(pid, name) =>
              window.confirm(`Xóa ${name} khỏi đội?`) &&
              runAction(
                () => teamApi.removeMember(teamId, pid),
                `Đã xóa ${name} khỏi đội.`,
              )
            }
            onRespondRequest={(reqId, action) =>
              runAction(
                () => teamApi.respondToTeamRequest(reqId, action),
                action === "ACCEPT"
                  ? "Đã duyệt thành viên mới!"
                  : action === "REJECT"
                    ? "Đã từ chối yêu cầu."
                    : "Đã hủy lời mời.",
              )
            }
          />
        )}

        {activeTab === "schedule" && isMember && (
          <TeamScheduleTab
            practices={practices}
            matches={matches}
            isCaptain={isCaptain}
            onOpenCreatePractice={() => setActiveModal("practice")}
            onOpenCreateMatchReq={() => setActiveModal("matchReq")}
          />
        )}

        {activeTab === "requests" && isMember && (
          <TeamMatchRequestsTab
            direction={direction}
            items={mrState.items}
            loading={mrLoading}
            isCaptain={isCaptain}
            actionLoading={actionLoading}
            onChangeDirection={setDir}
            onOpenCreateMatchReq={() => setActiveModal("matchReq")}
            onPublish={(reqId) =>
              window.confirm("Mở công khai kèo này để các đội khác đăng ký?") &&
              runAction(
                () => teamApi.publishMatchRequest(reqId),
                "Đã mở công khai kèo đấu!",
              )
            }
            onCancelRequest={(reqId) =>
              window.confirm(
                "Hủy kèo đấu này? Lưu ý booking sân (nếu có) không tự hủy.",
              ) &&
              runAction(
                () => teamApi.cancelMatchRequest(reqId),
                "Đã hủy kèo đấu.",
              )
            }
            onRespondReg={(regId, action) =>
              runAction(
                () => teamApi.respondToMatchRegistration(regId, action),
                (res) =>
                  res?.outcome === "MATCH_CONFIRMED"
                    ? "Chốt trận thành công! Xem lịch ở tab Lịch trình."
                    : action === "ACCEPT"
                      ? "Đã chuyển vào hàng chờ xác nhận."
                      : "Đã cập nhật phản hồi kèo.",
              )
            }
          />
        )}

        {activeTab === "posts" && (
          <TeamPostsTab
            posts={postsState.items}
            loading={postsLoading}
            error={postsState.error}
            isMember={isMember}
            apiReady={postsState.apiReady}
          />
        )}
      </main>

      {activeModal === "edit" && (
        <TeamFormModal
          initialTeam={team}
          loading={actionLoading}
          onSubmit={(payload) =>
            runAction(
              () => teamApi.updateTeam(teamId, payload),
              "Đã cập nhật đội.",
              { closeModal: true },
            )
          }
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === "join" && (
        <JoinTeamModal
          teamName={team.name}
          loading={actionLoading}
          onSubmit={(msg) =>
            runAction(
              () => teamApi.createJoinRequest(teamId, msg),
              "Đã gửi đơn xin vào đội!",
              { closeModal: true },
            )
          }
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === "invite" && (
        <InvitePlayerModal
          loading={actionLoading}
          onSubmit={(payload) =>
            runAction(
              () => teamApi.invitePlayer(teamId, payload),
              "Đã gửi lời mời!",
              { closeModal: true },
            )
          }
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === "transfer" && (
        <TransferCaptainModal
          members={members}
          myPlayerId={myPlayerId}
          loading={actionLoading}
          onSubmit={(newCapId) =>
            runAction(
              () => teamApi.transferCaptain(teamId, newCapId),
              "Đã chuyển quyền đội trưởng!",
              { closeModal: true },
            )
          }
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === "practice" && (
        <CreatePracticeModal
          loading={actionLoading}
          onSubmit={(payload) =>
            runAction(
              () => teamApi.createPractice(teamId, payload),
              "Đã tạo buổi tập mới!",
              {
                closeModal: true,
                after: () => {
                  setTab("schedule");
                  refresh();
                },
              },
            )
          }
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === "matchReq" && (
        <CreateMatchRequestModal
          defaultSkill={team.skillLevel || "AMATEUR"}
          loading={actionLoading}
          onSubmit={(payload) =>
            runAction(
              () => teamApi.createMatchRequest(teamId, payload),
              "Đã tạo kèo giao hữu!",
              {
                closeModal: true,
                after: () => {
                  setDir("HOSTED");
                  refresh();
                },
              },
            )
          }
          onClose={() => setActiveModal(null)}
        />
      )}

      {toast && (
        <div
          className={`tm-toast ${
            toast.type === "success" ? "is-success" : "is-error"
          }`}
        >
          {toast.type === "success" && <Check size={15} />}
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  );
}
