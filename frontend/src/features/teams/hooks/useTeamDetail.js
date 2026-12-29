import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";

import { teamApi } from "../api/teamApi";
import { DETAIL_TABS } from "../utils/teamHelpers";
import { useToast } from "./useToast";

export function useTeamDetail() {
  const { teamId } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { toast, showToast } = useToast();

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

  const [activeModal, setActiveModal] = useState(null); // edit | join | invite | transfer | practice | matchReq
  const [actionLoading, setActionLoading] = useState(false);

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

  const refresh = useCallback(() => setRefreshTick((n) => n + 1), []);

  // Tải thông tin đội, thành viên, lịch tập, trận đấu và quyền user hiện tại
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const [
          teamRes,
          membersRes,
          practicesRes,
          matchesRes,
          meRes,
          myReqsRes,
        ] = await Promise.all([
          teamApi.getTeamById(teamId),
          teamApi.getTeamMembers(teamId),
          teamApi
            .getTeamPractices(teamId, { limit: 50 })
            .catch(() => ({ items: [] })),
          teamApi
            .getTeamMatches(teamId, { limit: 50 })
            .catch(() => ({ items: [] })),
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
        const cap = matchedMember?.roleId?.code === "TEAM_CAPTAIN";

        let teamRequests = [];
        if (cap) {
          const reqRes = await teamApi
            .getTeamRequests(teamId, { status: "PENDING", limit: 50 })
            .catch(() => ({ items: [] }));
          teamRequests = reqRes.items || [];
        }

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
          requests: teamRequests,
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

  // Tải riêng danh sách MatchRequests nội bộ khi đang ở tab Kèo đấu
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

  const handleUpdateTeam = (payload) =>
    runAction(() => teamApi.updateTeam(teamId, payload), "Đã cập nhật đội.", {
      closeModal: true,
    });

  const handleJoinTeam = (msg) =>
    runAction(
      () => teamApi.createJoinRequest(teamId, msg),
      "Đã gửi đơn xin vào đội!",
      { closeModal: true },
    );

  const handleCancelMyRequest = (reqId) =>
    window.confirm("Bạn muốn hủy đơn xin vào đội?") &&
    runAction(
      () => teamApi.respondToTeamRequest(reqId, "CANCEL"),
      "Đã hủy đơn xin vào đội.",
    );

  const handleInvitePlayer = (payload) =>
    runAction(() => teamApi.invitePlayer(teamId, payload), "Đã gửi lời mời!", {
      closeModal: true,
    });

  const handleTransferCaptain = (newCapId) =>
    runAction(
      () => teamApi.transferCaptain(teamId, newCapId),
      "Đã chuyển quyền đội trưởng!",
      { closeModal: true },
    );

  const handleRemoveMember = (pid, name) =>
    window.confirm(`Xóa ${name} khỏi đội?`) &&
    runAction(
      () => teamApi.removeMember(teamId, pid),
      `Đã xóa ${name} khỏi đội.`,
    );

  const handleRespondRequest = (reqId, action) =>
    runAction(
      () => teamApi.respondToTeamRequest(reqId, action),
      action === "ACCEPT"
        ? "Đã duyệt thành viên mới!"
        : action === "REJECT"
          ? "Đã từ chối yêu cầu."
          : "Đã hủy lời mời.",
    );

  const handleLeaveTeam = () =>
    window.confirm("Bạn chắc chắn muốn rời đội bóng này?") &&
    runAction(() => teamApi.leaveTeam(teamId), "Bạn đã rời đội.");

  const handleDisbandTeam = () =>
    window.confirm("Giải tán đội sẽ không thể hoàn tác. Bạn chắc chắn chứ?") &&
    runAction(() => teamApi.disbandTeam(teamId), "Đã giải tán đội bóng.", {
      after: () => navigate("/teams"),
    });

  const handleCreatePractice = (payload) =>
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
    );

  const handleCreateMatchRequest = (payload) =>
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
    );

  const handlePublishMatchReq = (reqId) =>
    window.confirm("Mở công khai kèo này để các đội khác đăng ký?") &&
    runAction(
      () => teamApi.publishMatchRequest(reqId),
      "Đã mở công khai kèo đấu!",
    );

  const handleCancelMatchReq = (reqId) =>
    window.confirm(
      "Hủy kèo đấu này? Lưu ý booking sân (nếu có) không tự hủy.",
    ) && runAction(() => teamApi.cancelMatchRequest(reqId), "Đã hủy kèo đấu.");

  const handleRespondMatchReg = (regId, action) =>
    runAction(
      () => teamApi.respondToMatchRegistration(regId, action),
      (res) =>
        res?.outcome === "MATCH_CONFIRMED"
          ? "Chốt trận thành công! Xem lịch ở tab Lịch trình."
          : action === "ACCEPT"
            ? "Đã chuyển vào hàng chờ xác nhận."
            : "Đã cập nhật phản hồi kèo.",
    );

  return {
    team,
    members,
    practices,
    matches,
    requests,
    myPlayerId,
    myPendingRequest,
    error,
    loading,
    isMember,
    isCaptain,
    visibleTabs,
    activeTab,
    direction,
    mrItems: mrState.items,
    mrLoading,
    activeModal,
    setActiveModal,
    actionLoading,
    toast,
    setTab,
    setDir,
    handleUpdateTeam,
    handleJoinTeam,
    handleCancelMyRequest,
    handleInvitePlayer,
    handleTransferCaptain,
    handleRemoveMember,
    handleRespondRequest,
    handleLeaveTeam,
    handleDisbandTeam,
    handleCreatePractice,
    handleCreateMatchRequest,
    handlePublishMatchReq,
    handleCancelMatchReq,
    handleRespondMatchReg,
  };
}
