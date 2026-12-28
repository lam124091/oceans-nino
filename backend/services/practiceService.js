import mongoose from "mongoose";

import {
  ACTIVE_BOOKING_STATUSES,
  PRACTICE_STATUSES,
  PRACTICE_VISIBILITIES,
} from "../constants/enums.js";
import Booking from "../models/booking.model.js";
import PracticeParticipant from "../models/practice-participant.model.js";
import Practice from "../models/practice.model.js";
import TeamMember from "../models/team-member.model.js";
import Team from "../models/team.model.js";
import createServiceError from "../utils/createServiceError.js";
import * as playerService from "./playerService.js";

const isTeamCaptain = async (teamId, playerId, session = null) => {
  const member = await TeamMember.findOne({ teamId, playerId })
    .populate("roleId", "code scope")
    .session(session);

  return Boolean(
    member &&
    member.roleId &&
    member.roleId.scope === "TEAM" &&
    member.roleId.code === "TEAM_CAPTAIN",
  );
};

const isTeamMember = async (teamId, playerId) => {
  const member = await TeamMember.findOne({ teamId, playerId }).select("_id");
  return Boolean(member);
};

// 1. Tạo buổi tập mới (TEAM_ONLY hoặc PUBLIC)
const createPractice = async (actorPlayerId, teamId, payload = {}) => {
  if (!teamId || !mongoose.Types.ObjectId.isValid(teamId)) {
    throw createServiceError("Invalid teamId", 400);
  }

  const team = await Team.findById(teamId).select("_id status");
  if (!team || team.status !== "ACTIVE") {
    throw createServiceError("Active team not found", 404);
  }

  const {
    title,
    description = "",
    location = "",
    courtId = null,
    startTime,
    endTime,
    visibility = "TEAM_ONLY",
    minPlayers = 4,
    maxPlayers = null,
  } = payload;

  const trimmedTitle = String(title || "").trim();
  if (!trimmedTitle) {
    throw createServiceError("Practice title is required", 400);
  }

  const trimmedLocation = String(location || "").trim();
  if (!trimmedLocation) {
    throw createServiceError("Practice location is required", 400);
  }

  const start = new Date(startTime);
  const end = new Date(endTime);
  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    end <= start
  ) {
    throw createServiceError("Invalid startTime or endTime", 400);
  }
  if (start <= new Date()) {
    throw createServiceError("startTime must be in the future", 400);
  }

  const normalizedVisibility = String(visibility).trim().toUpperCase();
  if (!PRACTICE_VISIBILITIES.includes(normalizedVisibility)) {
    throw createServiceError(
      `Invalid visibility: ${normalizedVisibility}`,
      400,
    );
  }

  const minP = Number(minPlayers);
  if (!Number.isInteger(minP) || minP < 1) {
    throw createServiceError("minPlayers must be an integer >= 1", 400);
  }

  let maxP = null;
  if (maxPlayers !== null && maxPlayers !== undefined && maxPlayers !== "") {
    maxP = Number(maxPlayers);
    if (!Number.isInteger(maxP) || maxP < minP) {
      throw createServiceError(
        "maxPlayers must be an integer >= minPlayers (or null for unlimited)",
        400,
      );
    }
  }

  if (courtId && !mongoose.Types.ObjectId.isValid(courtId)) {
    throw createServiceError("Invalid courtId", 400);
  }

  let practice = null;
  try {
    practice = await Practice.create({
      teamId,
      createdBy: actorPlayerId,
      title: trimmedTitle,
      description: String(description || "").trim(),
      location: trimmedLocation,
      courtId: courtId || null,
      startTime: start,
      endTime: end,
      visibility: normalizedVisibility,
      minPlayers: minP,
      maxPlayers: maxP,
      status: "SCHEDULED",
    });

    // Người tạo tự động tham gia (lưu sang collection PracticeParticipant)
    await PracticeParticipant.create({
      practiceId: practice._id,
      playerId: actorPlayerId,
      participantType: "TEAM_MEMBER",
      status: "JOINED",
    });

    return practice;
  } catch (error) {
    if (practice) {
      await Practice.findByIdAndDelete(practice._id);
    }
    if (error.name === "ValidationError" || error.name === "CastError") {
      throw createServiceError(error.message, 400);
    }
    throw error;
  }
};

// 2. Danh sách buổi tập PUBLIC đang mở (cho trang Home / tìm kèo)
const getPublicPractices = async (query = {}) => {
  const { search, page = 1, limit = 12 } = query;
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const filter = {
    visibility: "PUBLIC",
    status: "SCHEDULED",
    startTime: { $gt: new Date() },
  };

  if (search && String(search).trim()) {
    const escaped = String(search)
      .trim()
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    filter.$or = [{ title: regex }, { location: regex }];
  }

  const [items, total] = await Promise.all([
    Practice.find(filter)
      .populate("teamId", "name logo area")
      .populate("courtId", "name address courtType environment pricePerHour")
      .sort({ startTime: 1 })
      .skip(skip)
      .limit(limitNum),
    Practice.countDocuments(filter),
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

// 3. Danh sách lịch tập của 1 Team (tab Schedule trong trang Team)
const getTeamPractices = async (teamId, query = {}) => {
  if (!teamId || !mongoose.Types.ObjectId.isValid(teamId)) {
    throw createServiceError("Invalid teamId", 400);
  }

  const { status, page = 1, limit = 20 } = query;
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const filter = { teamId };
  if (status) {
    const normalizedStatus = String(status).trim().toUpperCase();
    if (!PRACTICE_STATUSES.includes(normalizedStatus)) {
      throw createServiceError(`Invalid status: ${normalizedStatus}`, 400);
    }
    filter.status = normalizedStatus;
  }

  const [items, total] = await Promise.all([
    Practice.find(filter)
      .populate("courtId", "name address courtType environment pricePerHour")
      .populate({
        path: "createdBy",
        select: "userId",
        populate: { path: "userId", select: "name avatar" },
      })
      .sort({ startTime: -1 })
      .skip(skip)
      .limit(limitNum),
    Practice.countDocuments(filter),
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

// 4. Chi tiết buổi tập (kèm danh sách PracticeParticipant JOINED & activeBooking)
const getPracticeById = async (practiceId) => {
  if (!practiceId || !mongoose.Types.ObjectId.isValid(practiceId)) {
    throw createServiceError("Invalid practiceId", 400);
  }

  const practice = await Practice.findById(practiceId)
    .populate("teamId", "name logo area status")
    .populate(
      "courtId",
      "name address images courtType environment pricePerHour",
    )
    .populate({
      path: "createdBy",
      select: "userId",
      populate: { path: "userId", select: "name avatar" },
    });

  if (!practice) {
    throw createServiceError("Practice not found", 404);
  }

  const [participants, activeBooking] = await Promise.all([
    PracticeParticipant.find({
      practiceId: practice._id,
      status: "JOINED",
    })
      .populate({
        path: "playerId",
        select: "userId primaryPosition skillLevel",
        populate: { path: "userId", select: "name avatar" },
      })
      .sort({ createdAt: 1 }),
    // Nối 1 chiều sang Booking để biết ngay đã đặt sân hay chưa
    Booking.findOne({
      practiceId: practice._id,
      status: { $in: ACTIVE_BOOKING_STATUSES },
    })
      .select("-contactInfo")
      .populate(
        "courtId",
        "name address images courtType environment pricePerHour",
      ),
  ]);

  return {
    practice,
    participants,
    activeBooking,
  };
};

// 5. Cập nhật thông tin / mở PUBLIC / hủy / đánh dấu hoàn thành (createdBy hoặc TEAM_CAPTAIN)
const updatePractice = async (accountId, practiceId, payload = {}) => {
  if (!practiceId || !mongoose.Types.ObjectId.isValid(practiceId)) {
    throw createServiceError("Invalid practiceId", 400);
  }

  const playerId = await playerService.getPlayerIdByAccountId(accountId);
  const practice = await Practice.findById(practiceId);
  if (!practice) {
    throw createServiceError("Practice not found", 404);
  }

  const isCreator = String(practice.createdBy) === String(playerId);
  const captain = await isTeamCaptain(practice.teamId, playerId);
  if (!isCreator && !captain) {
    throw createServiceError(
      "Forbidden: only the practice creator or team captain can update this practice",
      403,
    );
  }

  const allowedFields = [
    "title",
    "description",
    "location",
    "courtId",
    "startTime",
    "endTime",
    "visibility",
    "minPlayers",
    "maxPlayers",
    "status",
  ];

  for (const field of allowedFields) {
    if (payload[field] !== undefined) {
      if (field === "visibility") {
        const v = String(payload.visibility).trim().toUpperCase();
        if (!PRACTICE_VISIBILITIES.includes(v)) {
          throw createServiceError(`Invalid visibility: ${v}`, 400);
        }
        practice.visibility = v;
      } else if (field === "status") {
        const s = String(payload.status).trim().toUpperCase();
        if (!PRACTICE_STATUSES.includes(s)) {
          throw createServiceError(`Invalid status: ${s}`, 400);
        }
        practice.status = s;
      } else if (field === "startTime" || field === "endTime") {
        const d = new Date(payload[field]);
        if (Number.isNaN(d.getTime())) {
          throw createServiceError(`Invalid ${field}`, 400);
        }
        practice[field] = d;
      } else if (field === "minPlayers") {
        const minP = Number(payload.minPlayers);
        if (!Number.isInteger(minP) || minP < 1) {
          throw createServiceError("minPlayers must be an integer >= 1", 400);
        }
        practice.minPlayers = minP;
      } else if (field === "maxPlayers") {
        if (payload.maxPlayers === null || payload.maxPlayers === "") {
          practice.maxPlayers = null;
        } else {
          const maxP = Number(payload.maxPlayers);
          if (!Number.isInteger(maxP) || maxP < 1) {
            throw createServiceError(
              "maxPlayers must be an integer >= 1 or null",
              400,
            );
          }
          practice.maxPlayers = maxP;
        }
      } else if (field === "location") {
        const loc = String(payload.location || "").trim();
        if (!loc) {
          throw createServiceError("Practice location cannot be empty", 400);
        }
        practice.location = loc;
      } else {
        practice[field] = payload[field];
      }
    }
  }

  if (practice.endTime <= practice.startTime) {
    throw createServiceError("endTime must be after startTime", 400);
  }
  if (
    practice.maxPlayers !== null &&
    practice.maxPlayers < practice.minPlayers
  ) {
    throw createServiceError(
      "maxPlayers must be greater than or equal to minPlayers",
      400,
    );
  }

  await practice.save();
  return practice;
};

// 6. Tham gia buổi tập (lưu qua PracticeParticipant, chặn trùng khung giờ)
const joinPractice = async (accountId, practiceId) => {
  if (!practiceId || !mongoose.Types.ObjectId.isValid(practiceId)) {
    throw createServiceError("Invalid practiceId", 400);
  }

  const playerId = await playerService.getPlayerIdByAccountId(accountId);
  const practice = await Practice.findById(practiceId);
  if (!practice) {
    throw createServiceError("Practice not found", 404);
  }
  if (practice.status !== "SCHEDULED") {
    throw createServiceError(
      `Cannot join a practice with status ${practice.status}`,
      400,
    );
  }

  const member = await isTeamMember(practice.teamId, playerId);
  if (practice.visibility === "TEAM_ONLY" && !member) {
    throw createServiceError(
      "Forbidden: this practice is for team members only",
      403,
    );
  }
  const participantType = member ? "TEAM_MEMBER" : "GUEST";

  const existing = await PracticeParticipant.findOne({
    practiceId: practice._id,
    playerId,
  });
  if (existing && existing.status === "JOINED") {
    throw createServiceError("You have already joined this practice", 409);
  }

  // Kiểm tra trùng khung giờ với buổi tập SCHEDULED khác mà player đang JOINED
  const myJoinedRows = await PracticeParticipant.find({
    playerId,
    status: "JOINED",
    practiceId: { $ne: practice._id },
  }).select("practiceId");

  if (myJoinedRows.length > 0) {
    const joinedPracticeIds = myJoinedRows.map((row) => row.practiceId);
    const conflict = await Practice.findOne({
      _id: { $in: joinedPracticeIds },
      status: "SCHEDULED",
      startTime: { $lt: practice.endTime },
      endTime: { $gt: practice.startTime },
    }).select("_id title startTime endTime");

    if (conflict) {
      throw createServiceError(
        `Time conflict with another practice: "${conflict.title}"`,
        409,
      );
    }
  }

  // Đếm số người JOINED hiện tại để so với maxPlayers (nếu có đặt trần)
  const joinedCount = await PracticeParticipant.countDocuments({
    practiceId: practice._id,
    status: "JOINED",
  });
  if (practice.maxPlayers !== null && joinedCount >= practice.maxPlayers) {
    throw createServiceError("This practice is already full", 409);
  }

  let participant;
  if (existing) {
    // Trước đó đã DECLINED -> cập nhật lại JOINED (tránh lỗi E11000 unique index)
    existing.status = "JOINED";
    existing.participantType = participantType;
    participant = await existing.save();
  } else {
    participant = await PracticeParticipant.create({
      practiceId: practice._id,
      playerId,
      participantType,
      status: "JOINED",
    });
  }

  const newJoinedCount = joinedCount + 1;
  // TODO: nếu newJoinedCount >= practice.minPlayers && !practice.bookingReminderSent
  //       -> bắn chuông báo đủ người nhắc đi đặt sân và set bookingReminderSent = true

  return {
    practice,
    participant,
    joinedCount: newJoinedCount,
  };
};

// 7. Rút lui khỏi buổi tập (đổi status sang DECLINED, không xóa cứng)
const leavePractice = async (accountId, practiceId) => {
  if (!practiceId || !mongoose.Types.ObjectId.isValid(practiceId)) {
    throw createServiceError("Invalid practiceId", 400);
  }

  const playerId = await playerService.getPlayerIdByAccountId(accountId);
  const practice = await Practice.findById(practiceId);
  if (!practice) {
    throw createServiceError("Practice not found", 404);
  }
  if (practice.status !== "SCHEDULED") {
    throw createServiceError(
      `Cannot leave a practice with status ${practice.status}`,
      400,
    );
  }

  const participant = await PracticeParticipant.findOne({
    practiceId: practice._id,
    playerId,
    status: "JOINED",
  });
  if (!participant) {
    throw createServiceError("You are not a participant of this practice", 404);
  }

  participant.status = "DECLINED";
  await participant.save();

  return {
    practice,
    participant,
  };
};

export {
  createPractice,
  getPublicPractices,
  getTeamPractices,
  getPracticeById,
  updatePractice,
  joinPractice,
  leavePractice,
};
