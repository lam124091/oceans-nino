import { ACTIVE_BOOKING_STATUSES } from "../constants/enums.js";
import Booking from "../models/booking.model.js";
import MatchRegistration from "../models/match-registration.model.js";
import MatchRequest from "../models/match-request.model.js";
import Match from "../models/match.model.js";
import Team from "../models/team.model.js";
import createServiceError from "../utils/createServiceError.js";
import {
  getMembership,
  hasTeamPerm,
  isExpired,
  isValidId,
  requireHostCaptain,
} from "./matchRequestService.js";
import {
  getTeamCaptainPlayerId,
  notifyByPlayerId,
} from "./notificationService.js";
import * as playerService from "./playerService.js";

const ACTIVE_REG_STATUSES = ["INVITED", "JOINED", "CONFIRMED"];
const PENDING_REG_STATUSES = ["INVITED", "JOINED"];
const RESPOND_ACTIONS = ["ACCEPT", "DECLINE", "CANCEL"];

// Mời lại / nộp lại trên cùng 1 document để tránh lỗi trùng E11000
const upsertRegistration = async ({
  matchRequestId,
  teamId,
  type,
  status,
  playerId,
  message = "",
}) => {
  const existing = await MatchRegistration.findOne({ matchRequestId, teamId });
  if (existing) {
    if (ACTIVE_REG_STATUSES.includes(existing.status)) {
      throw createServiceError(
        `Team already has an active registration (${existing.status})`,
        409,
      );
    }
    Object.assign(existing, {
      type,
      status,
      registeredBy: playerId,
      respondedBy: null,
      respondedAt: null,
      message: String(message).trim(),
    });
    return existing.save();
  }
  return MatchRegistration.create({
    matchRequestId,
    teamId,
    type,
    status,
    registeredBy: playerId,
    message: String(message).trim(),
  });
};

// Chốt trận 1 bước bằng atomic findOneAndUpdate + rollback thủ công
const finalizeMatch = async ({
  matchRequest,
  registration,
  actorPlayerId,
  expectedRegStatus,
}) => {
  const now = new Date();
  const teamAId = matchRequest.teamId;
  const teamBId = registration.teamId;
  if (String(teamAId) === String(teamBId)) {
    throw createServiceError("A team cannot play against itself", 400);
  }

  // Chặn cứng trùng giờ giữa các Match đã SCHEDULED
  const conflict = await Match.findOne({
    status: "SCHEDULED",
    startTime: { $lt: matchRequest.endTime },
    endTime: { $gt: matchRequest.startTime },
    $or: [
      { teamAId: { $in: [teamAId, teamBId] } },
      { teamBId: { $in: [teamAId, teamBId] } },
    ],
  }).select("_id");
  if (conflict) {
    throw createServiceError(
      "One of the teams already has a match in this time slot",
      409,
    );
  }

  // 1. Khóa kèo OPEN -> MATCHED (kèm check visibility để tránh race Luật 2)
  const lockedReq = await MatchRequest.findOneAndUpdate(
    {
      _id: matchRequest._id,
      status: "OPEN",
      visibility: matchRequest.visibility,
    },
    { $set: { status: "MATCHED" } },
    { new: true },
  );
  if (!lockedReq) {
    throw createServiceError("Match request state changed, please retry", 409);
  }

  // 2. Khóa đơn -> CONFIRMED
  const confirmedReg = await MatchRegistration.findOneAndUpdate(
    { _id: registration._id, status: expectedRegStatus },
    {
      $set: {
        status: "CONFIRMED",
        respondedBy: actorPlayerId,
        respondedAt: now,
      },
    },
    { new: true },
  );
  if (!confirmedReg) {
    await MatchRequest.updateOne(
      { _id: matchRequest._id },
      { $set: { status: "OPEN" } },
    );
    throw createServiceError("Registration state changed, please retry", 409);
  }

  // 3. Tạo Match (lỗi thì hoàn tác bước 1 & 2)
  let match;
  try {
    match = await Match.create({
      teamAId,
      teamBId,
      matchRequestId: matchRequest._id,
      matchFormat: matchRequest.matchFormat,
      startTime: matchRequest.startTime,
      endTime: matchRequest.endTime,
      location: matchRequest.location,
      courtId: matchRequest.courtId || null,
      skillLevel: matchRequest.skillLevel,
      status: "SCHEDULED",
    });
  } catch (err) {
    await Promise.all([
      MatchRequest.updateOne(
        { _id: matchRequest._id },
        { $set: { status: "OPEN" } },
      ),
      MatchRegistration.updateOne(
        { _id: registration._id },
        {
          $set: {
            status: expectedRegStatus,
            respondedBy: registration.respondedBy || null,
            respondedAt: registration.respondedAt || null,
          },
        },
      ),
    ]);
    if (err.code === 11000) {
      throw createServiceError("This match request already has a match", 409);
    }
    throw err;
  }

  // 4. Cập nhật Booking và chuyển các đơn còn lại sang NOT_SELECTED.
  await Promise.all([
    lockedReq.save(),
    Booking.updateMany(
      {
        matchRequestId: matchRequest._id,
        status: { $in: ACTIVE_BOOKING_STATUSES },
      },
      { $set: { matchId: match._id } },
    ),
    MatchRegistration.updateMany(
      {
        matchRequestId: matchRequest._id,
        _id: { $ne: registration._id },
        status: { $in: PENDING_REG_STATUSES },
      },
      { $set: { status: "NOT_SELECTED", respondedBy: null, respondedAt: now } },
    ),
  ]);

  // 5. Hủy các đơn đang chờ của cả 2 đội ở các kèo OPEN khác bị giao giờ
  const otherReqIds = await MatchRequest.find({
    _id: { $ne: matchRequest._id },
    status: "OPEN",
    startTime: { $lt: matchRequest.endTime },
    endTime: { $gt: matchRequest.startTime },
  }).distinct("_id");
  if (otherReqIds.length) {
    await MatchRegistration.updateMany(
      {
        matchRequestId: { $in: otherReqIds },
        teamId: { $in: [teamAId, teamBId] },
        status: { $in: PENDING_REG_STATUSES },
      },
      { $set: { status: "CANCELLED", respondedBy: null, respondedAt: now } },
    );
  }

  const [capA, capB] = await Promise.all([
    getTeamCaptainPlayerId(teamAId),
    getTeamCaptainPlayerId(teamBId),
  ]);

  await Promise.all([
    capA &&
      notifyByPlayerId({
        recipientPlayerId: capA,
        actorPlayerId,
        type: "MATCH_CONFIRMED",
        title: "Kèo đấu đã được chốt",
        message: `Trận ${match.matchFormat} tại ${match.location} đã được xác nhận.`,
        targetType: "MATCH",
        targetId: match._id,
        actionUrl: `/matches/${match._id}`,
      }),
    capB &&
      notifyByPlayerId({
        recipientPlayerId: capB,
        actorPlayerId,
        type: "MATCH_CONFIRMED",
        title: "Kèo đấu đã được chốt",
        message: `Trận ${match.matchFormat} tại ${match.location} đã được xác nhận.`,
        targetType: "MATCH",
        targetId: match._id,
        actionUrl: `/matches/${match._id}`,
      }),
  ]);

  return { match, matchRequest: lockedReq, registration: confirmedReg };
};

// 1. Đội A mời thêm 1 đội vào kèo đang OPEN
const inviteTeam = async (
  accountId,
  requestId,
  { teamId: targetTeamId, message = "" } = {},
) => {
  const { playerId, request } = await requireHostCaptain(accountId, requestId);
  if (request.status !== "OPEN" || isExpired(request)) {
    throw createServiceError("Match request is no longer open", 400);
  }
  if (
    !isValidId(targetTeamId) ||
    String(targetTeamId) === String(request.teamId)
  ) {
    throw createServiceError("Valid target teamId is required", 400);
  }
  if (!(await Team.exists({ _id: targetTeamId, status: "ACTIVE" }))) {
    throw createServiceError("Target team not found or inactive", 404);
  }

  const registration = await upsertRegistration({
    matchRequestId: request._id,
    teamId: targetTeamId,
    type: "INVITED",
    status: "INVITED",
    playerId,
    message,
  });
  return { registration };
};

// 2. Captain đội khác đăng ký đấu vào kèo PUBLIC
const applyToMatchRequest = async (
  accountId,
  requestId,
  { message = "" } = {},
) => {
  if (!isValidId(requestId)) {
    throw createServiceError("Invalid match request id", 400);
  }
  const playerId = await playerService.getPlayerIdByAccountId(accountId);
  const membership = await getMembership(playerId);
  if (!hasTeamPerm(membership, "match:create_team")) {
    throw createServiceError("Forbidden: only a team captain can apply", 403);
  }

  const [teamActive, request] = await Promise.all([
    Team.exists({ _id: membership.teamId, status: "ACTIVE" }),
    MatchRequest.findOne({ _id: requestId, visibility: "PUBLIC" }),
  ]);
  if (!teamActive)
    throw createServiceError("Your team is no longer active", 400);
  if (!request) throw createServiceError("Public match request not found", 404);
  if (request.status !== "OPEN" || isExpired(request)) {
    throw createServiceError("Match request is no longer open", 400);
  }
  if (String(request.teamId) === String(membership.teamId)) {
    throw createServiceError("Cannot apply to your own match request", 400);
  }

  const registration = await upsertRegistration({
    matchRequestId: request._id,
    teamId: membership.teamId,
    type: "APPLIED",
    status: "JOINED",
    playerId,
    message,
  });
  return { registration };
};

// 3. Phản hồi đơn (ACCEPT / DECLINE / CANCEL) — Luật 2
const respondToRegistration = async (
  accountId,
  registrationId,
  { action } = {},
) => {
  if (!isValidId(registrationId)) {
    throw createServiceError("Invalid registration id", 400);
  }
  const act = String(action || "")
    .trim()
    .toUpperCase();
  if (!RESPOND_ACTIONS.includes(act)) {
    throw createServiceError(
      `action must be one of: ${RESPOND_ACTIONS.join(", ")}`,
      400,
    );
  }

  const playerId = await playerService.getPlayerIdByAccountId(accountId);
  const membership = await getMembership(playerId);
  if (!hasTeamPerm(membership, "match:create_team")) {
    throw createServiceError('Forbidden: missing "match:create_team"', 403);
  }

  const reg = await MatchRegistration.findById(registrationId);
  if (!reg) throw createServiceError("Registration not found", 404);
  const reqDoc = await MatchRequest.findById(reg.matchRequestId);
  if (!reqDoc) throw createServiceError("Match request not found", 404);

  const actorTeam = String(membership.teamId);
  const isHost = actorTeam === String(reqDoc.teamId);
  const isTarget = actorTeam === String(reg.teamId);
  if (!isHost && !isTarget) throw createServiceError("Forbidden", 403);
  if (!PENDING_REG_STATUSES.includes(reg.status)) {
    throw createServiceError(
      `Cannot ${act.toLowerCase()} a ${reg.status} registration`,
      400,
    );
  }

  if (act === "ACCEPT") {
    if (!isTarget || reg.status !== "INVITED") {
      throw createServiceError(
        "Only the invited team can accept an invitation",
        403,
      );
    }
    if (reqDoc.status !== "OPEN" || isExpired(reqDoc)) {
      throw createServiceError("Match request is no longer open", 400);
    }
    if (reqDoc.visibility === "DIRECT") {
      const confirmed = await finalizeMatch({
        matchRequest: reqDoc,
        registration: reg,
        actorPlayerId: playerId,
        expectedRegStatus: "INVITED",
      });
      return { outcome: "MATCH_CONFIRMED", ...confirmed };
    }
    const updated = await MatchRegistration.findOneAndUpdate(
      { _id: reg._id, status: "INVITED" },
      {
        $set: {
          status: "JOINED",
          respondedBy: playerId,
          respondedAt: new Date(),
        },
      },
      { new: true },
    );
    if (!updated) {
      throw createServiceError("Registration state changed, please retry", 409);
    }
    return { outcome: "MOVED_TO_JOINED", registration: updated, match: null };
  }

  const allowed =
    (act === "DECLINE" &&
      ((reg.status === "INVITED" && isTarget) ||
        (reg.status === "JOINED" && isHost))) ||
    (act === "CANCEL" &&
      ((reg.status === "INVITED" && isHost) ||
        (reg.status === "JOINED" && isTarget)));
  if (!allowed) {
    throw createServiceError(`Forbidden: cannot ${act} this registration`, 403);
  }

  const nextStatus = act === "DECLINE" ? "DECLINED" : "CANCELLED";
  const updated = await MatchRegistration.findOneAndUpdate(
    { _id: reg._id, status: reg.status },
    {
      $set: {
        status: nextStatus,
        respondedBy: playerId,
        respondedAt: new Date(),
      },
    },
    { new: true },
  );
  if (!updated) {
    throw createServiceError("Registration state changed, please retry", 409);
  }
  return { outcome: nextStatus, registration: updated };
};

// 4. Captain Đội A chọn 1 đội JOINED -> tạo Match
const confirmMatchRegistration = async (
  accountId,
  requestId,
  registrationId,
) => {
  if (!isValidId(registrationId)) {
    throw createServiceError("Invalid registration id", 400);
  }
  const { playerId, request } = await requireHostCaptain(accountId, requestId);
  if (request.status !== "OPEN" || isExpired(request)) {
    throw createServiceError("Match request is no longer open", 400);
  }

  const reg = await MatchRegistration.findOne({
    _id: registrationId,
    matchRequestId: request._id,
  });
  if (!reg) {
    throw createServiceError("Registration not found for this request", 404);
  }
  if (reg.status !== "JOINED") {
    throw createServiceError(
      `Expected JOINED registration, got ${reg.status}`,
      400,
    );
  }

  return finalizeMatch({
    matchRequest: request,
    registration: reg,
    actorPlayerId: playerId,
    expectedRegStatus: "JOINED",
  });
};

export {
  inviteTeam,
  applyToMatchRequest,
  respondToRegistration,
  confirmMatchRegistration,
};
