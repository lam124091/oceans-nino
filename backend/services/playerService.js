import mongoose from "mongoose";

import Player from "../models/player.model.js";
import TeamMember from "../models/team-member.model.js";
import User from "../models/user.model.js";
import createServiceError from "../utils/createServiceError.js";

const getPlayerIdByAccountId = async (accountId) => {
  const user = await User.findOne({ accountId }).select("_id");
  if (!user) {
    throw createServiceError("User profile not found", 404);
  }

  const player = await Player.findOne({ userId: user._id }).select("_id");
  if (!player) {
    throw createServiceError("Player profile not found", 404);
  }

  return player._id;
};

const getMyProfile = async (accountId) => {
  const user = await User.findOne({ accountId });
  if (!user) {
    throw createServiceError("User profile not found", 404);
  }

  const player = await Player.findOne({ userId: user._id });
  if (!player) {
    throw createServiceError("Player profile not found", 404);
  }

  // Lấy đội hiện tại để header có thể điều hướng thẳng tới trang chi tiết đội.
  const membership = await TeamMember.findOne({ playerId: player._id })
    .select("teamId")
    .lean();

  return { user, player, membership };
};

const updateMyProfile = async (accountId, payload = {}) => {
  const user = await User.findOne({ accountId });
  if (!user) {
    throw createServiceError("User profile not found", 404);
  }

  const player = await Player.findOne({ userId: user._id });
  if (!player) {
    throw createServiceError("Player profile not found", 404);
  }

  // Chỉ cho phép cập nhật các trường hợp lệ trên User
  const allowedUserFields = [
    "name",
    "dateOfBirth",
    "phone",
    "avatar",
    "gender",
    "address",
  ];
  for (const field of allowedUserFields) {
    if (payload[field] !== undefined) {
      // Nếu phone gửi lên rỗng thì xóa hẳn khỏi doc để không dính unique index
      if (field === "phone" && payload.phone === "") {
        user.phone = undefined;
      } else {
        user[field] = payload[field];
      }
    }
  }

  // Chỉ cho phép cập nhật các trường hợp lệ trên Player
  const allowedPlayerFields = [
    "primaryPosition",
    "secondaryPosition",
    "skillLevel",
    "heightCm",
    "weightKg",
    "dominantHand",
    "preferredArea",
    "bio",
    "isLookingForTeam",
  ];
  for (const field of allowedPlayerFields) {
    if (payload[field] !== undefined) {
      player[field] = payload[field];
    }
  }

  try {
    await user.save();
    await player.save();
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.phone) {
      throw createServiceError("Phone number is already in use", 409);
    }
    if (error.name === "ValidationError") {
      throw createServiceError(error.message, 400);
    }
    throw error;
  }

  return { user, player };
};

const searchPlayers = async (query = {}) => {
  const {
    position,
    skillLevel,
    province,
    city,
    isLookingForTeam,
    search,
    page = 1,
    limit = 12,
  } = query;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  // 1. Lọc điều kiện thuộc User trước (nếu có)
  const userFilter = {};
  if (province)
    userFilter["address.province"] = new RegExp(province.trim(), "i");
  if (city) userFilter["address.city"] = new RegExp(city.trim(), "i");
  if (search) userFilter.name = new RegExp(search.trim(), "i");

  const playerFilter = {};
  if (Object.keys(userFilter).length > 0) {
    const matchedUsers = await User.find(userFilter).select("_id");
    playerFilter.userId = { $in: matchedUsers.map((u) => u._id) };
  }

  // 2. Lọc điều kiện thuộc Player
  if (position) {
    const pos = position.trim().toUpperCase();
    playerFilter.$or = [{ primaryPosition: pos }, { secondaryPosition: pos }];
  }
  if (skillLevel) {
    playerFilter.skillLevel = skillLevel.trim().toUpperCase();
  }
  if (isLookingForTeam !== undefined) {
    playerFilter.isLookingForTeam =
      isLookingForTeam === true || isLookingForTeam === "true";
  }

  const [players, total] = await Promise.all([
    Player.find(playerFilter)
      .populate({
        path: "userId",
        select: "-phone -accountId", // Ẩn SĐT và accountId khi xem người khác
      })
      .sort({ "ratingStats.avgFairPlay": -1, matchesPlayed: -1, createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    Player.countDocuments(playerFilter),
  ]);

  return {
    items: players,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  };
};

const getPlayerById = async (playerId) => {
  if (!mongoose.Types.ObjectId.isValid(playerId)) {
    throw createServiceError("Invalid player id", 400);
  }

  const player = await Player.findById(playerId).populate({
    path: "userId",
    select: "-phone -accountId", // Ẩn SĐT và accountId khi xem người khác
  });

  if (!player) {
    throw createServiceError("Player not found", 404);
  }

  return player;
};

export {
  getPlayerIdByAccountId,
  getMyProfile,
  updateMyProfile,
  searchPlayers,
  getPlayerById,
};
