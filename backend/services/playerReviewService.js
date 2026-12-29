import mongoose from "mongoose";

import Match from "../models/match.model.js";
import PlayerReview from "../models/player-review.model.js";
import Player from "../models/player.model.js";
import TeamMember from "../models/team-member.model.js";
import createServiceError from "../utils/createServiceError.js";
import * as playerService from "./playerService.js";

const isValidId = (id) => Boolean(id && mongoose.Types.ObjectId.isValid(id));
const round1 = (val) => Math.round(val * 10) / 10;

// TODO: Đối chiếu lại với field lưu danh sách ra sân (PLAYED / NO_SHOW) trong match.model.js của bạn
// Hiện tạm check cả 2 người có thuộc teamAId / teamBId của trận đấu hay không
const checkMatchParticipants = async (match, reviewerId, revieweeId) => {
  const members = await TeamMember.find({
    teamId: { $in: [match.teamAId, match.teamBId] },
    playerId: { $in: [reviewerId, revieweeId] },
  })
    .select("playerId")
    .lean();

  const memberIds = new Set(members.map((m) => String(m.playerId)));
  if (!memberIds.has(String(reviewerId))) {
    throw createServiceError(
      "You can only review players in a match you participated in",
      403,
    );
  }
  if (!memberIds.has(String(revieweeId))) {
    throw createServiceError(
      "Target player did not participate in this match",
      400,
    );
  }
};

// Tính lại Player.ratingStats sau khi tạo mới (hoặc sau này khi Admin ẩn/xóa review)
const recalculatePlayerRatingStats = async (playerId) => {
  const [stats] = await PlayerReview.aggregate([
    {
      $match: {
        revieweeId: new mongoose.Types.ObjectId(String(playerId)),
        status: "ACTIVE",
      },
    },
    {
      $group: {
        _id: "$revieweeId",
        avgFairPlay: { $avg: "$fairPlay" },
        avgPunctuality: { $avg: "$punctuality" },
        avgTeamwork: { $avg: "$teamwork" },
        avgSkill: { $avg: "$skill" },
        totalReviews: { $sum: 1 },
      },
    },
  ]);

  const ratingStats = stats
    ? {
        avgFairPlay: round1(stats.avgFairPlay),
        avgPunctuality: round1(stats.avgPunctuality),
        avgTeamwork: round1(stats.avgTeamwork),
        avgSkill: round1(stats.avgSkill),
        totalReviews: stats.totalReviews,
      }
    : {
        avgFairPlay: 0,
        avgPunctuality: 0,
        avgTeamwork: 0,
        avgSkill: 0,
        totalReviews: 0,
      };

  await Player.findByIdAndUpdate(playerId, { ratingStats });
  return ratingStats;
};

// 1. Tạo đánh giá người chơi sau trận COMPLETED
const createPlayerReview = async (accountId, payload = {}) => {
  const {
    matchId,
    revieweeId,
    fairPlay,
    punctuality,
    teamwork,
    skill,
    comment = "",
  } = payload;

  if (!isValidId(matchId)) {
    throw createServiceError("Invalid match id", 400);
  }
  if (!isValidId(revieweeId)) {
    throw createServiceError("Invalid reviewee id", 400);
  }

  const scores = {
    fairPlay: Number(fairPlay),
    punctuality: Number(punctuality),
    teamwork: Number(teamwork),
    skill: Number(skill),
  };
  for (const [key, value] of Object.entries(scores)) {
    if (!Number.isFinite(value) || value < 1 || value > 5) {
      throw createServiceError(`${key} must be a number between 1 and 5`, 400);
    }
  }

  const reviewerId = await playerService.getPlayerIdByAccountId(accountId);
  if (String(reviewerId) === String(revieweeId)) {
    throw createServiceError("You cannot review yourself", 400);
  }

  const [match, revieweeExists] = await Promise.all([
    Match.findById(matchId).select("teamAId teamBId status").lean(),
    Player.exists({ _id: revieweeId }),
  ]);
  if (!match) {
    throw createServiceError("Match not found", 404);
  }
  if (!revieweeExists) {
    throw createServiceError("Player not found", 404);
  }
  if (match.status !== "COMPLETED") {
    throw createServiceError("Only completed matches can be reviewed", 400);
  }

  await checkMatchParticipants(match, reviewerId, revieweeId);

  try {
    const review = await PlayerReview.create({
      matchId: match._id,
      reviewerId,
      revieweeId,
      fairPlay: scores.fairPlay,
      punctuality: scores.punctuality,
      teamwork: scores.teamwork,
      skill: scores.skill,
      comment: String(comment ?? "").trim(),
    });

    const ratingStats = await recalculatePlayerRatingStats(revieweeId);
    await review.populate({
      path: "reviewerId",
      select: "userId",
      populate: { path: "userId", select: "name avatar" },
    });

    return { review, ratingStats };
  } catch (error) {
    if (error.code === 11000) {
      throw createServiceError(
        "You have already reviewed this player for this match",
        409,
      );
    }
    if (error.name === "ValidationError") {
      throw createServiceError(error.message, 400);
    }
    throw error;
  }
};

// 2. PUBLIC: Xem danh sách đánh giá của 1 người chơi + ratingStats
const getPlayerReviews = async (playerId, query = {}) => {
  if (!isValidId(playerId)) {
    throw createServiceError("Invalid player id", 400);
  }

  const player = await Player.findById(playerId).select("ratingStats").lean();
  if (!player) {
    throw createServiceError("Player not found", 404);
  }

  const pageNum = Math.max(1, Number(query.page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(query.limit) || 10));
  const skip = (pageNum - 1) * limitNum;

  const filter = { revieweeId: playerId, status: "ACTIVE" };
  const [items, total] = await Promise.all([
    PlayerReview.find(filter)
      .populate({
        path: "reviewerId",
        select: "userId",
        populate: { path: "userId", select: "name avatar" },
      })
      .populate("matchId", "matchFormat startTime location")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    PlayerReview.countDocuments(filter),
  ]);

  return {
    ratingStats: player.ratingStats,
    items,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  };
};

export { recalculatePlayerRatingStats, createPlayerReview, getPlayerReviews };
