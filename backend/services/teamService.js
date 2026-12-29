import mongoose from "mongoose";

import Player from "../models/player.model.js";
import Role from "../models/role.model.js";
import TeamMember from "../models/team-member.model.js";
import Team from "../models/team.model.js";
import createServiceError from "../utils/createServiceError.js";
import * as playerService from "./playerService.js";

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// trước khi Team.create() / team.save() không gán area: "" (nếu typeof area !== "object" hoặc rỗng thì gán null).
const getTeamRoleOrThrow = async (code, session = null) => {
  const role = await Role.findOne({ code, scope: "TEAM" }).session(session);
  if (!role) {
    throw createServiceError(
      `Team role "${code}" not found. Please run seedRbac.js first.`,
      500,
    );
  }
  return role;
};

// 1. Tạo đội mới (người tạo tự động thành TEAM_CAPTAIN)
const createTeam = async (accountId, payload = {}) => {
  const {
    name,
    logo = null,
    description = "",
    area = null,
    isRecruiting = true,
  } = payload;

  const trimmedName = String(name || "").trim();
  if (!trimmedName) {
    throw createServiceError("Team name is required", 400);
  }

  const session = await mongoose.startSession();
  try {
    let result = null;

    await session.withTransaction(async () => {
      const playerId = await playerService.getPlayerIdByAccountId(accountId);

      // Chặn 1 player thuộc 2 đội cùng lúc
      const existingMembership = await TeamMember.findOne({ playerId }).session(
        session,
      );
      if (existingMembership) {
        throw createServiceError(
          "You already belong to a team. Leave or disband your current team first.",
          409,
        );
      }

      const captainRole = await getTeamRoleOrThrow("TEAM_CAPTAIN", session);

      const [team] = await Team.create(
        [
          {
            name: trimmedName,
            logo,
            description: String(description || "").trim(),
            area,
            isRecruiting: Boolean(isRecruiting),
            status: "ACTIVE",
          },
        ],
        { session },
      );

      const [membership] = await TeamMember.create(
        [
          {
            teamId: team._id,
            playerId,
            roleId: captainRole._id,
          },
        ],
        { session },
      );

      // Đã có đội thì tắt cờ Free Agent
      await Player.findByIdAndUpdate(
        playerId,
        { $set: { isLookingForTeam: false } },
        { session },
      );

      result = { team, membership };
    });

    return result;
  } catch (error) {
    if (error.code === 11000) {
      throw createServiceError(
        "Team name already exists or you already belong to a team",
        409,
      );
    }
    if (error.name === "ValidationError" || error.name === "CastError") {
      throw createServiceError(error.message, 400);
    }
    throw error;
  } finally {
    await session.endSession();
  }
};

// 2. Danh sách & lọc đội (Public)
const getTeams = async (query = {}) => {
  const { search, province, city, isRecruiting, page = 1, limit = 12 } = query;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const filter = { status: "ACTIVE" };
  if (search && String(search).trim()) {
    filter.name = new RegExp(escapeRegex(String(search).trim()), "i");
  }
  if (province && String(province).trim()) {
    filter["area.province"] = new RegExp(
      escapeRegex(String(province).trim()),
      "i",
    );
  }
  if (city && String(city).trim()) {
    filter["area.city"] = new RegExp(escapeRegex(String(city).trim()), "i");
  }
  if (isRecruiting === "true" || isRecruiting === true) {
    filter.isRecruiting = true;
  } else if (isRecruiting === "false" || isRecruiting === false) {
    filter.isRecruiting = false;
  }

  const [teams, total] = await Promise.all([
    Team.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
    Team.countDocuments(filter),
  ]);

  // Đếm động số thành viên bằng countDocuments / aggregate
  const teamIds = teams.map((t) => t._id);
  const counts = await TeamMember.aggregate([
    { $match: { teamId: { $in: teamIds } } },
    { $group: { _id: "$teamId", count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

  const items = teams.map((t) => ({
    ...t.toJSON(),
    memberCount: countMap.get(String(t._id)) || 0,
  }));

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

// 3. Chi tiết 1 đội (Public)
const getTeamById = async (teamId) => {
  if (!mongoose.Types.ObjectId.isValid(teamId)) {
    throw createServiceError("Invalid teamId", 400);
  }

  const team = await Team.findById(teamId);
  if (!team) {
    throw createServiceError("Team not found", 404);
  }

  const memberCount = await TeamMember.countDocuments({ teamId: team._id });

  return {
    ...team.toJSON(),
    memberCount,
  };
};

// 4. Cập nhật thông tin đội (TEAM_CAPTAIN)
const updateTeam = async (teamId, payload = {}) => {
  const allowedFields = ["name", "logo", "description", "area", "isRecruiting"];
  const updates = {};

  for (const field of allowedFields) {
    if (payload[field] !== undefined) {
      updates[field] =
        field === "name" || field === "description"
          ? String(payload[field]).trim()
          : payload[field];
    }
  }

  if (Object.keys(updates).length === 0) {
    throw createServiceError("No valid fields provided for update", 400);
  }

  try {
    const team = await Team.findOneAndUpdate(
      { _id: teamId, status: "ACTIVE" },
      { $set: updates },
      { new: true, runValidators: true },
    );

    if (!team) {
      throw createServiceError("Active team not found", 404);
    }

    return team;
  } catch (error) {
    if (error.code === 11000) {
      throw createServiceError("Team name already exists", 409);
    }
    if (error.name === "ValidationError" || error.name === "CastError") {
      throw createServiceError(error.message, 400);
    }
    throw error;
  }
};

// 5. Danh sách thành viên trong đội (giấu phone & accountId của User)
const getTeamMembers = async (teamId) => {
  if (!mongoose.Types.ObjectId.isValid(teamId)) {
    throw createServiceError("Invalid teamId", 400);
  }

  const team = await Team.findById(teamId).select("_id status");
  if (!team) {
    throw createServiceError("Team not found", 404);
  }

  const members = await TeamMember.find({ teamId })
    .populate("roleId", "code scope description")
    .populate({
      path: "playerId",
      select:
        "userId primaryPosition secondaryPosition skillLevel heightCm ratingStats",
      populate: {
        path: "userId",
        select: "-phone -accountId",
      },
    })
    .sort({ joinedAt: 1 });

  return members;
};

// 6. Kick thành viên khỏi đội (TEAM_CAPTAIN)
const removeMember = async (teamId, targetPlayerId, actorPlayerId) => {
  if (!mongoose.Types.ObjectId.isValid(targetPlayerId)) {
    throw createServiceError("Invalid playerId", 400);
  }

  if (String(targetPlayerId) === String(actorPlayerId)) {
    throw createServiceError(
      "Cannot kick yourself. Use leave or disband endpoint instead.",
      400,
    );
  }

  const targetMember = await TeamMember.findOne({
    teamId,
    playerId: targetPlayerId,
  }).populate("roleId", "code scope");

  if (!targetMember) {
    throw createServiceError("Member not found in this team", 404);
  }

  if (targetMember.roleId?.code === "TEAM_CAPTAIN") {
    throw createServiceError("Cannot kick the team captain", 400);
  }

  await TeamMember.findByIdAndDelete(targetMember._id);

  return { removedPlayerId: targetPlayerId };
};

// 7. Chuyển quyền Captain (không cần logout / đổi JWT)
const transferCaptain = async (
  teamId,
  currentCaptainPlayerId,
  newCaptainPlayerId,
) => {
  if (
    !newCaptainPlayerId ||
    !mongoose.Types.ObjectId.isValid(newCaptainPlayerId)
  ) {
    throw createServiceError("Valid newCaptainPlayerId is required", 400);
  }

  if (String(currentCaptainPlayerId) === String(newCaptainPlayerId)) {
    throw createServiceError("You are already the captain of this team", 400);
  }

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      // MongoDB không hỗ trợ chạy song song nhiều thao tác trên cùng một transaction session.
      const captainRole = await getTeamRoleOrThrow("TEAM_CAPTAIN", session);
      const memberRole = await getTeamRoleOrThrow("TEAM_MEMBER", session);

      const currentCap = await TeamMember.findOne({
        teamId,
        playerId: currentCaptainPlayerId,
      }).session(session);
      const nextCap = await TeamMember.findOne({
        teamId,
        playerId: newCaptainPlayerId,
      }).session(session);

      if (!currentCap) {
        throw createServiceError("Current captain membership not found", 404);
      }
      if (!nextCap) {
        throw createServiceError(
          "Target player is not a member of this team",
          404,
        );
      }

      currentCap.roleId = memberRole._id;
      nextCap.roleId = captainRole._id;

      await currentCap.save({ session });
      await nextCap.save({ session });
    });

    return { newCaptainPlayerId };
  } finally {
    await session.endSession();
  }
};

// 8. Rời đội (TEAM_MEMBER tự do rời; TEAM_CAPTAIN phải nhường quyền hoặc giải tán)
const leaveTeam = async (teamId, playerId, teamRole) => {
  if (teamRole?.code === "TEAM_CAPTAIN") {
    const memberCount = await TeamMember.countDocuments({ teamId });
    if (memberCount >= 2) {
      throw createServiceError(
        "Captain must transfer captaincy to another member before leaving the team",
        400,
      );
    }
    // Đội chỉ còn 1 mình Captain -> chuyển sang giải tán đội
    return disbandTeam(teamId);
  }

  const deleted = await TeamMember.findOneAndDelete({ teamId, playerId });
  if (!deleted) {
    throw createServiceError("You are not a member of this team", 404);
  }

  return { disbanded: false, leftTeamId: teamId };
};

// 9. Giải tán đội (Soft delete Team + xóa cứng TeamMember để nhả unique playerId)
const disbandTeam = async (teamId) => {
  const session = await mongoose.startSession();
  try {
    let disbandedTeam = null;

    await session.withTransaction(async () => {
      disbandedTeam = await Team.findOneAndUpdate(
        { _id: teamId, status: "ACTIVE" },
        {
          $set: {
            status: "DISBANDED",
            isRecruiting: false,
            disbandedAt: new Date(),
          },
        },
        { new: true, session },
      );

      if (!disbandedTeam) {
        throw createServiceError("Active team not found", 404);
      }

      await TeamMember.deleteMany({ teamId }).session(session);
    });

    return { disbanded: true, team: disbandedTeam };
  } finally {
    await session.endSession();
  }
};

export {
  createTeam,
  getTeams,
  getTeamById,
  updateTeam,
  getTeamMembers,
  removeMember,
  transferCaptain,
  leaveTeam,
  disbandTeam,
};
