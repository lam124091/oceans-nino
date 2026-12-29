import mongoose from "mongoose";

import {
  ACTIVE_BOOKING_STATUSES,
  MATCH_FORMATS,
  MATCH_REGISTRATION_STATUSES,
  MATCH_REGISTRATION_TYPES,
  MATCH_REQUEST_STATUSES,
  MATCH_REQUEST_VISIBILITIES,
  ROLE_SCOPE,
  SKILL_LEVELS,
} from "../constants/enums.js";
import Booking from "../models/booking.model.js";
import Court from "../models/court.model.js";
import MatchRegistration from "../models/match-registration.model.js";
import MatchRequest from "../models/match-request.model.js";
import Match from "../models/match.model.js";
import TeamMember from "../models/team-member.model.js";
import Team from "../models/team.model.js";
import createServiceError from "../utils/createServiceError.js";
import * as playerService from "./playerService.js";

import "../models/role.model.js";
import "../models/permission.model.js";

const PENDING_REG_STATUSES = ["INVITED", "JOINED"];

const isValidId = (id) => Boolean(id && mongoose.Types.ObjectId.isValid(id));

const isExpired = (reqDoc, now = new Date()) =>
  reqDoc.status === "EXPIRED" ||
  reqDoc.startTime <= now ||
  Boolean(reqDoc.expiresAt && reqDoc.expiresAt <= now);

const getMembership = (playerId) =>
  TeamMember.findOne({ playerId }).populate({
    path: "roleId",
    populate: { path: "permissions", select: "code scope" },
  });

const hasTeamPerm = (membership, code, teamId = null) => {
  if (!membership || (teamId && String(membership.teamId) !== String(teamId))) {
    return false;
  }
  const role = membership.roleId;
  return Boolean(
    role?.scope === ROLE_SCOPE.TEAM &&
    role.permissions?.some(
      (p) => p?.scope === ROLE_SCOPE.TEAM && p.code === code,
    ),
  );
};

const requireHostCaptain = async (accountId, requestId) => {
  if (!isValidId(requestId)) {
    throw createServiceError("Invalid match request id", 400);
  }
  const playerId = await playerService.getPlayerIdByAccountId(accountId);
  const [request, membership] = await Promise.all([
    MatchRequest.findById(requestId),
    getMembership(playerId),
  ]);
  if (!request) throw createServiceError("Match request not found", 404);
  if (!hasTeamPerm(membership, "match:create_team", request.teamId)) {
    throw createServiceError('Forbidden: missing "match:create_team"', 403);
  }
  return { playerId, request };
};

// 1. Captain Đội A tạo kèo (DIRECT hoặc PUBLIC)
const createMatchRequest = async (captainPlayerId, teamId, payload = {}) => {
  if (!isValidId(teamId)) throw createServiceError("Invalid teamId", 400);

  const {
    visibility = "PUBLIC",
    invitedTeamId = null,
    matchFormat,
    startTime,
    endTime,
    location = "",
    courtId = null,
    skillLevel,
    note = "",
    expiresAt = null,
  } = payload;

  const vis = String(visibility).trim().toUpperCase();
  if (!MATCH_REQUEST_VISIBILITIES.includes(vis)) {
    throw createServiceError(`Invalid visibility: ${vis}`, 400);
  }

  const format = String(matchFormat || "")
    .trim()
    .toLowerCase();
  if (!MATCH_FORMATS.includes(format)) {
    throw createServiceError(
      `matchFormat must be one of: ${MATCH_FORMATS.join(", ")}`,
      400,
    );
  }

  const normalizedSkill = skillLevel
    ? String(skillLevel).trim().toUpperCase()
    : null;
  if (normalizedSkill && !SKILL_LEVELS.includes(normalizedSkill)) {
    throw createServiceError(`Invalid skillLevel: ${normalizedSkill}`, 400);
  }

  const start = new Date(startTime);
  const end = new Date(endTime);
  const now = new Date();
  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    end <= start ||
    start <= now
  ) {
    throw createServiceError("Invalid or past startTime/endTime", 400);
  }

  let parsedExpires = start;
  if (expiresAt) {
    parsedExpires = new Date(expiresAt);
    if (
      Number.isNaN(parsedExpires.getTime()) ||
      parsedExpires <= now ||
      parsedExpires > start
    ) {
      throw createServiceError(
        "expiresAt must be in the future and <= startTime",
        400,
      );
    }
  }

  const hostTeam = await Team.findOne({ _id: teamId, status: "ACTIVE" }).select(
    "_id skillLevel",
  );
  if (!hostTeam) throw createServiceError("Active host team not found", 404);

  let finalLocation = String(location).trim();
  let validCourtId = null;
  if (courtId) {
    if (!isValidId(courtId)) throw createServiceError("Invalid courtId", 400);
    const court = await Court.findOne({
      _id: courtId,
      status: "AVAILABLE",
    }).select("name address");
    if (!court) throw createServiceError("Court not found or unavailable", 404);
    validCourtId = court._id;
    if (!finalLocation) {
      finalLocation = [
        court.name,
        court.address?.street,
        court.address?.ward,
        court.address?.city,
        court.address?.province,
      ]
        .filter(Boolean)
        .join(", ");
    }
  }
  if (!finalLocation) {
    throw createServiceError("location or courtId is required", 400);
  }

  let targetTeamId = null;
  if (vis === "DIRECT" || invitedTeamId) {
    if (!isValidId(invitedTeamId) || String(invitedTeamId) === String(teamId)) {
      throw createServiceError(
        "Valid invitedTeamId (different from host) is required",
        400,
      );
    }
    if (!(await Team.exists({ _id: invitedTeamId, status: "ACTIVE" }))) {
      throw createServiceError("Invited team not found or inactive", 404);
    }
    targetTeamId = invitedTeamId;
  }

  const matchRequest = await MatchRequest.create({
    teamId,
    createdBy: captainPlayerId,
    visibility: vis,
    matchFormat: format,
    startTime: start,
    endTime: end,
    location: finalLocation,
    courtId: validCourtId,
    skillLevel: normalizedSkill || hostTeam.skillLevel || "AMATEUR",
    note: String(note).trim(),
    status: "OPEN",
    expiresAt: parsedExpires,
  });

  let invitation = null;
  if (targetTeamId) {
    try {
      invitation = await MatchRegistration.create({
        matchRequestId: matchRequest._id,
        teamId: targetTeamId,
        type: "INVITED",
        status: "INVITED",
        registeredBy: captainPlayerId,
        message: String(note).trim(),
      });
    } catch (err) {
      await MatchRequest.findByIdAndDelete(matchRequest._id);
      throw err;
    }
  }

  return { matchRequest, invitation };
};

// 2. Đội A mở công khai kèo DIRECT -> PUBLIC (không hủy lời mời cũ)
const publishMatchRequest = async (accountId, requestId) => {
  const { request } = await requireHostCaptain(accountId, requestId);
  if (request.status !== "OPEN" || isExpired(request)) {
    throw createServiceError("Match request is no longer open", 400);
  }
  if (request.visibility === "PUBLIC") {
    throw createServiceError("Match request is already public", 400);
  }

  const updated = await MatchRequest.findOneAndUpdate(
    { _id: request._id, status: "OPEN", visibility: "DIRECT" },
    { $set: { visibility: "PUBLIC" } },
    { new: true },
  );
  if (!updated) {
    throw createServiceError("Match request state changed, please retry", 409);
  }
  return { matchRequest: updated };
};

// 3. Đội A hủy kèo OPEN (không tự hủy Booking)
const cancelMatchRequest = async (accountId, requestId) => {
  const { request } = await requireHostCaptain(accountId, requestId);
  if (request.status !== "OPEN") {
    throw createServiceError(`Cannot cancel status ${request.status}`, 400);
  }

  const updated = await MatchRequest.findOneAndUpdate(
    { _id: request._id, status: "OPEN" },
    { $set: { status: "CANCELLED" } },
    { new: true },
  );
  if (!updated) {
    throw createServiceError("Match request state changed, please retry", 409);
  }

  await MatchRegistration.updateMany(
    { matchRequestId: request._id, status: { $in: PENDING_REG_STATUSES } },
    {
      $set: { status: "CANCELLED", respondedBy: null, respondedAt: new Date() },
    },
  );

  const activeBooking = await Booking.findOne({
    matchRequestId: request._id,
    status: { $in: ACTIVE_BOOKING_STATUSES },
  }).select("_id status courtId startTime endTime");

  return { matchRequest: updated, activeBooking };
};

// 4. PUBLIC: Danh sách kèo công khai (Home & Xem tất cả)
const getPublicMatchRequests = async (query = {}) => {
  const {
    matchFormat,
    skillLevel,
    location,
    status,
    page = 1,
    limit = 12,
  } = query;
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
  const now = new Date();

  const st = status ? String(status).trim().toUpperCase() : "OPEN";
  if (!MATCH_REQUEST_STATUSES.includes(st)) {
    throw createServiceError(`Invalid status: ${st}`, 400);
  }

  const filter = { visibility: "PUBLIC" };
  if (st === "EXPIRED") {
    filter.$or = [
      { status: "EXPIRED" },
      { status: "OPEN", startTime: { $lte: now } },
      { status: "OPEN", expiresAt: { $lte: now } },
    ];
  } else {
    filter.status = st;
    if (st === "OPEN") {
      filter.startTime = { $gt: now };
      filter.expiresAt = { $gt: now };
    }
  }

  if (matchFormat) {
    const fmt = String(matchFormat).trim().toLowerCase();
    if (!MATCH_FORMATS.includes(fmt)) {
      throw createServiceError(`Invalid matchFormat: ${fmt}`, 400);
    }
    filter.matchFormat = fmt;
  }

  if (skillLevel) {
    const lvl = String(skillLevel).trim().toUpperCase();
    if (!SKILL_LEVELS.includes(lvl)) {
      throw createServiceError(`Invalid skillLevel: ${lvl}`, 400);
    }
    filter.skillLevel = lvl;
  }

  if (location?.trim()) {
    filter.location = {
      $regex: location.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      $options: "i",
    };
  }

  const [items, total] = await Promise.all([
    MatchRequest.find(filter)
      .populate("teamId", "name logo skillLevel area stats")
      .populate("courtId", "name region address images courtType pricePerHour")
      .sort({ startTime: 1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    MatchRequest.countDocuments(filter),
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

// 5. PUBLIC: Chi tiết 1 kèo PUBLIC
const getPublicMatchRequestById = async (requestId) => {
  if (!isValidId(requestId)) {
    throw createServiceError("Invalid match request id", 400);
  }
  const matchRequest = await MatchRequest.findOne({
    _id: requestId,
    visibility: "PUBLIC",
  })
    .populate("teamId", "name logo skillLevel area stats")
    .populate(
      "courtId",
      "name region address images courtType pricePerHour status",
    );
  if (!matchRequest) {
    throw createServiceError("Public match request not found", 404);
  }

  const [joinedCount, activeBooking] = await Promise.all([
    MatchRegistration.countDocuments({
      matchRequestId: matchRequest._id,
      status: "JOINED",
    }),
    Booking.findOne({
      matchRequestId: matchRequest._id,
      status: { $in: ACTIVE_BOOKING_STATUSES },
    })
      .select("courtId status startTime endTime")
      .populate("courtId", "name address pricePerHour"),
  ]);

  return { matchRequest, joinedCount, activeBooking };
};

// 6. AUTH: Kèo của đội (HOSTED / INVITED / APPLIED)
const getTeamMatchRequests = async (
  teamId,
  { direction = "HOSTED", status, page = 1, limit = 20 } = {},
) => {
  if (!isValidId(teamId)) throw createServiceError("Invalid teamId", 400);
  const dir = String(direction).trim().toUpperCase();
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;
  const st = status ? String(status).trim().toUpperCase() : null;

  if (dir === "HOSTED") {
    if (st && !MATCH_REQUEST_STATUSES.includes(st)) {
      throw createServiceError(`Invalid status: ${st}`, 400);
    }
    const filter = { teamId, ...(st ? { status: st } : {}) };
    const [items, total] = await Promise.all([
      MatchRequest.find(filter)
        .populate("courtId", "name region address images pricePerHour")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      MatchRequest.countDocuments(filter),
    ]);
    // Match chỉ lưu tham chiếu tới MatchRequest, nên tra ngược theo các request ID.
    const matches = await Match.find({
      matchRequestId: { $in: items.map((item) => item._id) },
    })
      .select("matchRequestId status startTime endTime location matchFormat")
      .lean();
    const matchByRequestId = new Map(
      matches.map((match) => [String(match.matchRequestId), match]),
    );

    return {
      direction: dir,
      items: items.map((item) => ({
        ...item.toObject(),
        match: matchByRequestId.get(String(item._id)) || null,
      })),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    };
  }

  if (!MATCH_REGISTRATION_TYPES.includes(dir)) {
    throw createServiceError(
      `direction must be HOSTED or one of: ${MATCH_REGISTRATION_TYPES.join(", ")}`,
      400,
    );
  }
  if (st && !MATCH_REGISTRATION_STATUSES.includes(st)) {
    throw createServiceError(`Invalid status: ${st}`, 400);
  }

  const filter = { teamId, type: dir, ...(st ? { status: st } : {}) };
  const [items, total] = await Promise.all([
    MatchRegistration.find(filter)
      .populate({
        path: "matchRequestId",
        populate: [
          { path: "teamId", select: "name logo skillLevel area" },
          { path: "courtId", select: "name address pricePerHour" },
        ],
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    MatchRegistration.countDocuments(filter),
  ]);
  return {
    direction: dir,
    items,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  };
};

// 7. AUTH: Chi tiết kèo theo ngữ cảnh người xem (chặn người ngoài xem DIRECT)
const getMatchRequestById = async (accountId, requestId) => {
  if (!isValidId(requestId)) {
    throw createServiceError("Invalid match request id", 400);
  }
  const playerId = await playerService.getPlayerIdByAccountId(accountId);
  const [membership, matchRequest] = await Promise.all([
    getMembership(playerId),
    MatchRequest.findById(requestId)
      .populate("teamId", "name logo skillLevel area stats")
      .populate(
        "courtId",
        "name region address images courtType pricePerHour status",
      ),
  ]);
  if (!matchRequest) throw createServiceError("Match request not found", 404);

  const viewerTeamId = membership?.teamId ? String(membership.teamId) : null;
  const isHost = viewerTeamId === String(matchRequest.teamId?._id);
  const myRegistration = viewerTeamId
    ? await MatchRegistration.findOne({
        matchRequestId: matchRequest._id,
        teamId: viewerTeamId,
      })
    : null;

  if (matchRequest.visibility === "DIRECT" && !isHost && !myRegistration) {
    throw createServiceError("Forbidden: private match invitation", 403);
  }

  const [activeBooking, registrations, match] = await Promise.all([
    Booking.findOne({
      matchRequestId: matchRequest._id,
      status: { $in: ACTIVE_BOOKING_STATUSES },
    })
      .select("courtId status startTime endTime")
      .populate("courtId", "name address pricePerHour"),
    isHost
      ? MatchRegistration.find({ matchRequestId: matchRequest._id })
          .populate("teamId", "name logo skillLevel area stats")
          .sort({ createdAt: -1 })
      : null,
    Match.findOne({ matchRequestId: matchRequest._id })
      .select("status startTime endTime location matchFormat")
      .lean(),
  ]);

  return { matchRequest, activeBooking, myRegistration, registrations, match };
};

export {
  isValidId,
  isExpired,
  getMembership,
  hasTeamPerm,
  requireHostCaptain,
  createMatchRequest,
  publishMatchRequest,
  cancelMatchRequest,
  getPublicMatchRequests,
  getPublicMatchRequestById,
  getTeamMatchRequests,
  getMatchRequestById,
};
