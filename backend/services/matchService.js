import mongoose from "mongoose";

import { ACTIVE_BOOKING_STATUSES } from "../constants/enums.js";
import Booking from "../models/booking.model.js";
import Match from "../models/match.model.js";
import Player from "../models/player.model.js";
import TeamMember from "../models/team-member.model.js";
import Team from "../models/team.model.js";
import createServiceError from "../utils/createServiceError.js";
import * as playerService from "./playerService.js";

import "../models/role.model.js";
import "../models/permission.model.js";

// Kiểm tra người thao tác có phải đội trưởng (có quyền trong 2 đội của trận) và trả về phía "A" | "B"
const requireMatchCaptain = async (
  accountId,
  match,
  requiredPermission = "match:confirm_score",
) => {
  const playerId = await playerService.getPlayerIdByAccountId(accountId);
  const teamAId = match.teamAId?._id || match.teamAId;
  const teamBId = match.teamBId?._id || match.teamBId;

  const membership = await TeamMember.findOne({
    playerId,
    teamId: { $in: [teamAId, teamBId] },
  }).populate({
    path: "roleId",
    select: "code scope permissions",
    populate: {
      path: "permissions",
      select: "code",
    },
  });

  if (!membership) {
    throw createServiceError(
      "You are not a member of either team in this match",
      403,
    );
  }

  const role = membership.roleId;
  const hasPermission =
    role?.scope === "TEAM" &&
    role.permissions?.some((perm) => perm.code === requiredPermission);

  if (!hasPermission) {
    throw createServiceError(
      "Only a team captain can perform this action",
      403,
    );
  }

  const side = String(membership.teamId) === String(teamAId) ? "A" : "B";
  return { playerId, teamId: membership.teamId, side };
};

// Dựng danh sách điểm danh cho 1 đội (nếu không gửi playedPlayerIds thì fallback chụp toàn bộ TeamMember là PLAYED)
const buildTeamParticipants = async (teamId, playedPlayerIds) => {
  const members = await TeamMember.find({ teamId }).select("playerId").lean();
  const memberIds = members.map((m) => String(m.playerId));
  const memberIdSet = new Set(memberIds);

  if (memberIds.length === 0) return [];

  if (playedPlayerIds === undefined || playedPlayerIds === null) {
    return memberIds.map((playerId) => ({
      playerId,
      teamId,
      status: "PLAYED",
    }));
  }

  if (!Array.isArray(playedPlayerIds)) {
    throw createServiceError("playedPlayerIds must be an array", 400);
  }

  const playedSet = new Set();
  for (const rawId of playedPlayerIds) {
    const id = String(rawId || "").trim();
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw createServiceError(`Invalid player id: ${id}`, 400);
    }
    if (!memberIdSet.has(id)) {
      throw createServiceError(
        "One or more players do not belong to your team",
        400,
      );
    }
    playedSet.add(id);
  }

  if (playedSet.size === 0) {
    throw createServiceError(
      "At least one player must be marked as played",
      400,
    );
  }

  return memberIds.map((playerId) => ({
    playerId,
    teamId,
    status: playedSet.has(playerId) ? "PLAYED" : "NO_SHOW",
  }));
};

// Dự phòng cho trận cũ (trước khi có participants) khi Admin phân xử từ DISPUTED -> COMPLETED
const ensureMissingTeamParticipants = async (match) => {
  const participants = match.participants || [];
  const existingTeamIds = new Set(participants.map((p) => String(p.teamId)));
  const missingTeamIds = [match.teamAId, match.teamBId].filter(
    (tId) => !existingTeamIds.has(String(tId)),
  );

  if (missingTeamIds.length === 0) return participants;

  for (const teamId of missingTeamIds) {
    const snapshot = await buildTeamParticipants(teamId, undefined);
    if (snapshot.length > 0) {
      await Match.updateOne(
        {
          _id: match._id,
          "participants.teamId": { $ne: teamId },
        },
        {
          $push: { participants: { $each: snapshot } },
        },
      );
    }
  }

  const fresh = await Match.findById(match._id).select("participants").lean();
  return fresh?.participants || participants;
};

// Tự động +1 / -1 thắng thua & số trận trên Team.stats (guard > 0 khi trừ để chống âm)
const updateTeamStats = async (teamAId, teamBId, winnerTeamId, delta = 1) => {
  const isTeamAWinner = String(winnerTeamId) === String(teamAId);
  const loserTeamId = isTeamAWinner ? teamBId : teamAId;

  const winnerFilter =
    delta < 0
      ? {
          _id: winnerTeamId,
          "stats.matchesPlayed": { $gt: 0 },
          "stats.wins": { $gt: 0 },
        }
      : { _id: winnerTeamId };

  const loserFilter =
    delta < 0
      ? {
          _id: loserTeamId,
          "stats.matchesPlayed": { $gt: 0 },
          "stats.losses": { $gt: 0 },
        }
      : { _id: loserTeamId };

  await Promise.all([
    Team.updateOne(winnerFilter, {
      $inc: {
        "stats.matchesPlayed": delta,
        "stats.wins": delta,
      },
    }),
    Team.updateOne(loserFilter, {
      $inc: {
        "stats.matchesPlayed": delta,
        "stats.losses": delta,
      },
    }),
  ]);
};

// Tự động +1 / -1 matchesPlayed (PLAYED) và noShowCount (NO_SHOW) dựa trên snapshot đã lưu trên Match
const updatePlayerStats = async (participants = [], delta = 1) => {
  const playedIds = [
    ...new Set(
      participants
        .filter((p) => p.status === "PLAYED" && p.playerId)
        .map((p) => String(p.playerId?._id || p.playerId)),
    ),
  ];

  const noShowIds = [
    ...new Set(
      participants
        .filter((p) => p.status === "NO_SHOW" && p.playerId)
        .map((p) => String(p.playerId?._id || p.playerId)),
    ),
  ];

  const tasks = [];

  if (playedIds.length > 0) {
    const filter =
      delta < 0
        ? { _id: { $in: playedIds }, matchesPlayed: { $gt: 0 } }
        : { _id: { $in: playedIds } };
    tasks.push(Player.updateMany(filter, { $inc: { matchesPlayed: delta } }));
  }

  if (noShowIds.length > 0) {
    const filter =
      delta < 0
        ? { _id: { $in: noShowIds }, noShowCount: { $gt: 0 } }
        : { _id: { $in: noShowIds } };
    tasks.push(Player.updateMany(filter, { $inc: { noShowCount: delta } }));
  }

  if (tasks.length > 0) {
    await Promise.all(tasks);
  }
};

// Helper dùng chung cho PlayerReview & Post (ACTIVITY) — sau này tách MatchParticipant sửa tại đây
const getPlayedPlayerIds = (match) => [
  ...new Set(
    (match?.participants || [])
      .filter((p) => p.status === "PLAYED" && p.playerId)
      .map((p) => String(p.playerId?._id || p.playerId)),
  ),
];

const hasPlayerPlayedMatch = async (matchId, playerId) => {
  if (
    !mongoose.Types.ObjectId.isValid(matchId) ||
    !mongoose.Types.ObjectId.isValid(playerId)
  ) {
    return false;
  }

  const exists = await Match.exists({
    _id: matchId,
    status: "COMPLETED",
    participants: {
      $elemMatch: {
        playerId,
        status: "PLAYED",
      },
    },
  });

  return Boolean(exists);
};

// Kiểm tra và chuẩn hóa tỉ số đầu vào (bóng rổ không hòa)
const parseValidScores = (scoreA, scoreB) => {
  const parsedScoreA = Number(scoreA);
  const parsedScoreB = Number(scoreB);

  if (
    !Number.isInteger(parsedScoreA) ||
    !Number.isInteger(parsedScoreB) ||
    parsedScoreA < 0 ||
    parsedScoreB < 0
  ) {
    throw createServiceError("Scores must be non-negative integers", 400);
  }

  if (parsedScoreA === parsedScoreB) {
    throw createServiceError("Basketball match cannot end in a draw", 400);
  }

  return { parsedScoreA, parsedScoreB };
};

// 1. Lấy danh sách trận (dùng chung cho Public & Admin — lọc status, matchFormat, skillLevel, teamId, playerId, from, to)
const getMatches = async (query = {}, { isAdmin = false } = {}) => {
  const {
    status,
    matchFormat,
    skillLevel,
    teamId,
    playerId,
    from,
    to,
    page = 1,
    limit = isAdmin ? 12 : 10,
  } = query;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(
    50,
    Math.max(1, Number(limit) || (isAdmin ? 12 : 10)),
  );
  const skip = (pageNum - 1) * limitNum;

  const filter = {};
  if (status) {
    filter.status = String(status).trim().toUpperCase();
  }
  if (matchFormat) {
    // Giữ nguyên định dạng "3x3" / "5x5" (không .toUpperCase())
    filter.matchFormat = String(matchFormat).trim();
  }
  if (skillLevel) {
    filter.skillLevel = String(skillLevel).trim().toUpperCase();
  }

  if (teamId) {
    if (!mongoose.Types.ObjectId.isValid(teamId)) {
      throw createServiceError("Invalid team id", 400);
    }
    filter.$or = [{ teamAId: teamId }, { teamBId: teamId }];
  }

  // Lọc lịch sử trận cá nhân kể cả khi cầu thủ đã đổi đội
  if (playerId) {
    if (!mongoose.Types.ObjectId.isValid(playerId)) {
      throw createServiceError("Invalid player id", 400);
    }
    filter.participants = {
      $elemMatch: {
        playerId,
        status: "PLAYED",
      },
    };
  }

  if (from || to) {
    filter.startTime = {};
    if (from) {
      const fromStr = String(from).trim();
      const fromDate = /^\d{4}-\d{2}-\d{2}$/.test(fromStr)
        ? new Date(`${fromStr}T00:00:00.000+07:00`)
        : new Date(fromStr);
      if (Number.isNaN(fromDate.getTime())) {
        throw createServiceError("Invalid 'from' date", 400);
      }
      filter.startTime.$gte = fromDate;
    }
    if (to) {
      const toStr = String(to).trim();
      const toDate = /^\d{4}-\d{2}-\d{2}$/.test(toStr)
        ? new Date(`${toStr}T23:59:59.999+07:00`)
        : new Date(toStr);
      if (Number.isNaN(toDate.getTime())) {
        throw createServiceError("Invalid 'to' date", 400);
      }
      filter.startTime.$lte = toDate;
    }
  }

  let findQuery = Match.find(filter)
    .populate("teamAId", "name logo stats")
    .populate("teamBId", "name logo stats")
    .populate("courtId", "name region address images courtType");

  if (isAdmin) {
    findQuery = findQuery
      .populate("cancelledBy", "email")
      .populate("result.resolvedByAdminId", "email");
  }

  const [items, total] = await Promise.all([
    findQuery.sort({ startTime: -1 }).skip(skip).limit(limitNum),
    Match.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  };
};

// Giữ alias phòng trường hợp chỗ khác còn gọi getMatchesForAdmin
const getMatchesForAdmin = (query = {}) => getMatches(query, { isAdmin: true });

// 2. Lấy danh sách trận của 1 đội (lọc được theo status)
const getTeamMatches = async (teamId, query = {}) => {
  if (!mongoose.Types.ObjectId.isValid(teamId)) {
    throw createServiceError("Invalid team id", 400);
  }
  return getMatches({ ...query, teamId }, { isAdmin: false });
};

// 3. Lấy danh sách trận của đội hiện tại đang đăng nhập
const getMyMatches = async (accountId, query = {}) => {
  const playerId = await playerService.getPlayerIdByAccountId(accountId);
  const membership = await TeamMember.findOne({ playerId }).select("teamId");

  if (!membership) {
    const pageNum = Math.max(1, Number(query.page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(query.limit) || 10));
    return {
      items: [],
      pagination: { page: pageNum, limit: limitNum, total: 0, totalPages: 0 },
    };
  }

  return getTeamMatches(membership.teamId, query);
};

// 4. Chi tiết 1 trận đấu + danh sách điểm danh + đơn đặt sân đang còn hiệu lực (nếu có)
const getMatchById = async (matchId) => {
  if (!mongoose.Types.ObjectId.isValid(matchId)) {
    throw createServiceError("Invalid match id", 400);
  }

  const match = await Match.findById(matchId)
    .populate("teamAId", "name logo area skillLevel stats")
    .populate("teamBId", "name logo area skillLevel stats")
    .populate(
      "courtId",
      "name region address images courtType environment pricePerHour operatingHours",
    )
    .populate("matchRequestId", "visibility status matchFormat")
    .populate({
      path: "participants.playerId",
      select: "userId primaryPosition skillLevel matchesPlayed",
      populate: {
        path: "userId",
        select: "name avatar",
      },
    })
    .populate("cancelledBy", "email");

  if (!match) {
    throw createServiceError("Match not found", 404);
  }

  // Khóa ngoại 1 chiều nằm bên Booking (tránh lệch 2 đầu)
  const activeBooking = await Booking.findOne({
    matchId: match._id,
    status: { $in: ACTIVE_BOOKING_STATUSES },
  })
    .sort({ createdAt: -1 })
    .lean();

  return {
    match: match.toObject(),
    activeBooking,
  };
};

// 5. Captain 2 đội gửi tỉ số kèm điểm danh đội mình (chặn gửi trùng, tự khớp -> COMPLETED + cộng stats, lệch -> DISPUTED)
const submitMatchResult = async (accountId, matchId, payload = {}) => {
  if (!mongoose.Types.ObjectId.isValid(matchId)) {
    throw createServiceError("Invalid match id", 400);
  }

  const { scoreA, scoreB, note = "", playedPlayerIds } = payload;
  const { parsedScoreA, parsedScoreB } = parseValidScores(scoreA, scoreB);

  const match = await Match.findById(matchId);
  if (!match) {
    throw createServiceError("Match not found", 404);
  }

  if (!["SCHEDULED", "AWAITING_CONFIRMATION"].includes(match.status)) {
    throw createServiceError(
      `Cannot submit result for match with status ${match.status}`,
      400,
    );
  }

  if (new Date() < match.startTime) {
    throw createServiceError(
      "Cannot submit result before the match starts",
      400,
    );
  }

  const { playerId, teamId, side } = await requireMatchCaptain(
    accountId,
    match,
    "match:confirm_score",
  );

  if (
    (side === "A" && match.result.teamASubmission) ||
    (side === "B" && match.result.teamBSubmission)
  ) {
    throw createServiceError("Your team has already submitted the result", 400);
  }

  const teamParticipants = await buildTeamParticipants(teamId, playedPlayerIds);

  const submissionField =
    side === "A" ? "result.teamASubmission" : "result.teamBSubmission";

  const submission = {
    scoreA: parsedScoreA,
    scoreB: parsedScoreB,
    submittedBy: playerId,
    submittedAt: new Date(),
    note: String(note || "")
      .trim()
      .slice(0, 300),
  };

  const updateOp = {
    $set: {
      [submissionField]: submission,
      status: "AWAITING_CONFIRMATION",
    },
  };
  if (teamParticipants.length > 0) {
    updateOp.$push = { participants: { $each: teamParticipants } };
  }

  // Update nguyên tử: chặn bấm đúp và dùng $push để 2 đội gửi cùng lúc không ghi đè nhau
  const updatedMatch = await Match.findOneAndUpdate(
    {
      _id: matchId,
      status: { $in: ["SCHEDULED", "AWAITING_CONFIRMATION"] },
      [submissionField]: null,
    },
    updateOp,
    { new: true },
  );

  if (!updatedMatch) {
    throw createServiceError(
      "Your team has already submitted the result or match status changed",
      409,
    );
  }

  const subA = updatedMatch.result?.teamASubmission;
  const subB = updatedMatch.result?.teamBSubmission;

  if (subA && subB) {
    const isMatched =
      subA.scoreA === subB.scoreA && subA.scoreB === subB.scoreB;

    if (isMatched) {
      const winnerTeamId =
        subA.scoreA > subA.scoreB ? updatedMatch.teamAId : updatedMatch.teamBId;

      // Chốt nguyên tử status -> COMPLETED trước khi cộng stats để không bao giờ cộng 2 lần
      const finalizedMatch = await Match.findOneAndUpdate(
        {
          _id: matchId,
          status: "AWAITING_CONFIRMATION",
        },
        {
          $set: {
            status: "COMPLETED",
            "result.finalScoreA": subA.scoreA,
            "result.finalScoreB": subA.scoreB,
            "result.winnerTeamId": winnerTeamId,
            "result.confirmedAt": new Date(),
          },
        },
        { new: true },
      );

      if (finalizedMatch) {
        await Promise.all([
          updateTeamStats(
            finalizedMatch.teamAId,
            finalizedMatch.teamBId,
            winnerTeamId,
            1,
          ),
          updatePlayerStats(finalizedMatch.participants, 1),
        ]);
        return { match: finalizedMatch };
      }

      const freshMatch = await Match.findById(matchId);
      return { match: freshMatch };
    }

    // Lệch tỉ số -> đẩy sang DISPUTED chờ Admin xử lý (chưa cộng stats đội hay cá nhân)
    const disputedMatch = await Match.findOneAndUpdate(
      {
        _id: matchId,
        status: "AWAITING_CONFIRMATION",
      },
      {
        $set: { status: "DISPUTED" },
      },
      { new: true },
    );

    return { match: disputedMatch || (await Match.findById(matchId)) };
  }

  return { match: updatedMatch };
};

// 6. Admin phân xử trận DISPUTED (hoặc chỉnh lại kết quả trận đã COMPLETED -> chỉ đổi -1/+1 Team.stats)
// Giữ nguyên result.confirmedAt cũ (không tự ghi đè khi Admin phân xử)
const resolveMatchResult = async (adminAccountId, matchId, payload = {}) => {
  if (!mongoose.Types.ObjectId.isValid(matchId)) {
    throw createServiceError("Invalid match id", 400);
  }

  const { scoreA, scoreB, note = "" } = payload;
  const { parsedScoreA, parsedScoreB } = parseValidScores(scoreA, scoreB);

  const match = await Match.findById(matchId);
  if (!match) {
    throw createServiceError("Match not found", 404);
  }

  if (!["DISPUTED", "COMPLETED"].includes(match.status)) {
    throw createServiceError(
      `Cannot resolve match with status ${match.status}`,
      400,
    );
  }

  const newWinnerTeamId =
    parsedScoreA > parsedScoreB ? match.teamAId : match.teamBId;
  const oldWinnerTeamId = match.result?.winnerTeamId || null;
  const wasCompleted = match.status === "COMPLETED";

  const filter = wasCompleted
    ? {
        _id: matchId,
        status: "COMPLETED",
        "result.winnerTeamId": oldWinnerTeamId,
      }
    : {
        _id: matchId,
        status: "DISPUTED",
      };

  const updatedMatch = await Match.findOneAndUpdate(
    filter,
    {
      $set: {
        status: "COMPLETED",
        "result.finalScoreA": parsedScoreA,
        "result.finalScoreB": parsedScoreB,
        "result.winnerTeamId": newWinnerTeamId,
        "result.resolvedByAdminId": adminAccountId,
        "result.resolvedAt": new Date(),
        "result.resolutionNote": String(note || "")
          .trim()
          .slice(0, 300),
      },
    },
    { new: true },
  );

  if (!updatedMatch) {
    throw createServiceError(
      "Match was already updated by another request",
      409,
    );
  }

  if (!wasCompleted) {
    // Đảm bảo trận cũ thiếu snapshot vẫn có đủ danh sách trước khi +1
    const finalParticipants = await ensureMissingTeamParticipants(updatedMatch);
    await Promise.all([
      updateTeamStats(match.teamAId, match.teamBId, newWinnerTeamId, 1),
      updatePlayerStats(finalParticipants, 1),
    ]);
    return {
      match: {
        ...updatedMatch.toObject(),
        participants: finalParticipants,
      },
    };
  }

  // Đổi đội thắng ở trận đã COMPLETED -> chỉ hoàn tác Team.stats, KHÔNG đụng Player.matchesPlayed / noShowCount
  if (oldWinnerTeamId && String(oldWinnerTeamId) !== String(newWinnerTeamId)) {
    await updateTeamStats(match.teamAId, match.teamBId, oldWinnerTeamId, -1);
    await updateTeamStats(match.teamAId, match.teamBId, newWinnerTeamId, 1);
  }

  return { match: updatedMatch };
};

// 7. Hủy trận (Captain hủy trước giờ đá; Admin hủy được cả trận đã chốt và tự trừ -1 Team.stats & Player stats từ snapshot)
const cancelMatch = async (
  accountId,
  matchId,
  { reason = "", isAdmin = false } = {},
) => {
  if (!mongoose.Types.ObjectId.isValid(matchId)) {
    throw createServiceError("Invalid match id", 400);
  }

  const match = await Match.findById(matchId);
  if (!match) {
    throw createServiceError("Match not found", 404);
  }

  if (!isAdmin) {
    await requireMatchCaptain(accountId, match, "match:cancel_team");
    if (match.status !== "SCHEDULED") {
      throw createServiceError(
        `Cannot cancel match with status ${match.status}`,
        400,
      );
    }
    if (new Date() >= match.startTime) {
      throw createServiceError(
        "Cannot cancel a match after start time has passed",
        400,
      );
    }
  } else if (match.status === "CANCELLED") {
    throw createServiceError("Match is already cancelled", 400);
  }

  const wasCompleted = match.status === "COMPLETED";
  const oldWinnerTeamId = match.result?.winnerTeamId || null;

  const cancelledMatch = await Match.findOneAndUpdate(
    { _id: matchId, status: match.status },
    {
      $set: {
        status: "CANCELLED",
        cancelledBy: accountId,
        cancelReason: String(reason || "")
          .trim()
          .slice(0, 300),
      },
    },
    { new: true },
  );

  if (!cancelledMatch) {
    throw createServiceError("Match status changed, please try again", 409);
  }

  if (wasCompleted) {
    const revertTasks = [updatePlayerStats(cancelledMatch.participants, -1)];
    if (oldWinnerTeamId) {
      revertTasks.push(
        updateTeamStats(match.teamAId, match.teamBId, oldWinnerTeamId, -1),
      );
    }
    await Promise.all(revertTasks);
  }

  return { match: cancelledMatch };
};

export {
  getMatches,
  getTeamMatches,
  getMyMatches,
  getMatchById,
  getMatchesForAdmin,
  submitMatchResult,
  resolveMatchResult,
  cancelMatch,
  getPlayedPlayerIds,
  hasPlayerPlayedMatch,
};
