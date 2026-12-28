import mongoose from "mongoose";

import {
  ACCOUNT_STATUSES,
  BOOKING_STATUSES,
  PLAYER_POSITIONS,
  PLAYER_SKILL_LEVELS,
  SKILL_LEVELS,
  SYSTEM_ROLE_CODES,
  TEAM_ROLE_CODES,
  TEAM_STATUSES,
} from "../constants/enums.js";
import Account from "../models/account.model.js";
import Booking from "../models/booking.model.js";
import Court from "../models/court.model.js";
import Match from "../models/match.model.js";
import Payment from "../models/payment.model.js";
import Player from "../models/player.model.js";
import Role from "../models/role.model.js";
import TeamMember from "../models/team-member.model.js";
import Team from "../models/team.model.js";
import User from "../models/user.model.js";
import createServiceError from "../utils/createServiceError.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const MAX_ZERO_FILL_DAYS = 90;
const ADMIN_SETTABLE_ACCOUNT_STATUSES = ACCOUNT_STATUSES.filter(
  (s) => s !== "pending",
);

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const toVnDateKey = (date) =>
  new Date(date.getTime() + VN_OFFSET_MS).toISOString().slice(0, 10);

const parseVnDateParam = (value, isEnd = false) => {
  const str = String(value).trim();
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(str)
    ? new Date(`${str}T${isEnd ? "23:59:59.999" : "00:00:00.000"}+07:00`)
    : new Date(str);

  if (Number.isNaN(parsed.getTime())) {
    throw createServiceError(`Invalid date parameter: ${str}`, 400);
  }
  return parsed;
};

const resolveDashboardRange = ({ period = "30d", from, to } = {}) => {
  const now = new Date();
  const todayVn = toVnDateKey(now);
  const startOfTodayVn = new Date(`${todayVn}T00:00:00.000+07:00`);
  const endOfTodayVn = new Date(`${todayVn}T23:59:59.999+07:00`);

  let rangeStart;
  let rangeEnd;
  let appliedPeriod = period;

  if (from || to) {
    rangeEnd = to ? parseVnDateParam(to, true) : endOfTodayVn;
    if (from) {
      rangeStart = parseVnDateParam(from, false);
    } else {
      const endVnKey = toVnDateKey(rangeEnd);
      rangeStart = new Date(
        new Date(`${endVnKey}T00:00:00.000+07:00`).getTime() - 29 * DAY_MS,
      );
    }
    appliedPeriod = "custom";
  } else {
    rangeEnd = endOfTodayVn;
    if (period === "7d") {
      rangeStart = new Date(startOfTodayVn.getTime() - 6 * DAY_MS);
    } else if (period === "month") {
      rangeStart = new Date(`${todayVn.slice(0, 7)}-01T00:00:00.000+07:00`);
    } else {
      appliedPeriod = "30d";
      rangeStart = new Date(startOfTodayVn.getTime() - 29 * DAY_MS);
    }
  }

  if (rangeStart > rangeEnd) {
    throw createServiceError("'from' date cannot be later than 'to' date", 400);
  }

  return { rangeStart, rangeEnd, appliedPeriod };
};

const getRoleByCode = async (code) => {
  const role = await Role.findOne({ code }).select("_id code").lean();
  if (!role) {
    throw createServiceError(
      `System/Team role "${code}" not found. Please run seedRbac first.`,
      500,
    );
  }
  return role;
};

const buildPlayerMatchStages = (playerRoleId) => [
  {
    $lookup: {
      from: User.collection.name,
      localField: "userId",
      foreignField: "_id",
      as: "user",
    },
  },
  { $unwind: "$user" },
  {
    $lookup: {
      from: Account.collection.name,
      localField: "user.accountId",
      foreignField: "_id",
      as: "account",
    },
  },
  { $unwind: "$account" },
  { $match: { "account.roleId": playerRoleId } },
];

const formatPlayerRow = (player, user, account, currentTeam = null) => ({
  _id: player._id,
  userId: user._id,
  accountId: account._id,
  name: user.name,
  email: account.email,
  phone: user.phone || null,
  avatar: user.avatar || null,
  gender: user.gender || null,
  dateOfBirth: user.dateOfBirth || null,
  address: user.address || null,
  status: account.status,
  accountCreatedAt: account.createdAt,
  primaryPosition: player.primaryPosition || null,
  secondaryPosition: player.secondaryPosition || null,
  skillLevel: player.skillLevel || null,
  heightCm: player.heightCm ?? null,
  weightKg: player.weightKg ?? null,
  dominantHand: player.dominantHand || null,
  preferredArea: player.preferredArea || null,
  bio: player.bio || "",
  isLookingForTeam: Boolean(player.isLookingForTeam),
  ratingStats: player.ratingStats || {
    avgFairPlay: 0,
    avgPunctuality: 0,
    avgTeamwork: 0,
    avgSkill: 0,
    totalReviews: 0,
  },
  matchesPlayed: player.matchesPlayed || 0,
  noShowCount: player.noShowCount || 0,
  currentTeam,
  createdAt: player.createdAt,
});

// 1. Tổng quan Dashboard (stats:view_system)
const getDashboardStats = async (query = {}) => {
  const { rangeStart, rangeEnd, appliedPeriod } = resolveDashboardRange(query);
  const playerRole = await getRoleByCode(SYSTEM_ROLE_CODES.PLAYER);

  // Lọc doanh thu theo ngày thu tiền thật (paidAt), giữ công thức đồng nhất với paymentService.getRevenueSummary
  const revenueMatch = {
    status: { $in: ["PAID", "REFUNDED"] },
    paidAt: { $gte: rangeStart, $lte: rangeEnd },
  };

  const [
    playerCountsByStatus,
    activeTeams,
    disbandedTeams,
    totalCourts,
    availableCourts,
    pendingBookingsCount,
    disputedMatchesCount,
    pendingCodCount,
    revenueSummaryAgg,
    revenueByDayAgg,
    bookingsByStatusAgg,
    topCourtsAgg,
    recentPendingBookings,
    recentDisputedMatches,
  ] = await Promise.all([
    Player.aggregate([
      ...buildPlayerMatchStages(playerRole._id),
      { $group: { _id: "$account.status", count: { $sum: 1 } } },
    ]),
    Team.countDocuments({ status: "ACTIVE" }),
    Team.countDocuments({ status: "DISBANDED" }),
    Court.countDocuments({}),
    Court.countDocuments({ status: "AVAILABLE" }),
    Booking.countDocuments({ status: "PENDING_APPROVAL" }),
    Match.countDocuments({ status: "DISPUTED" }),
    Payment.countDocuments({ method: "COD", status: "PENDING" }),
    Payment.aggregate([
      { $match: revenueMatch },
      {
        $group: {
          _id: null,
          grossCollected: { $sum: "$amount" },
          totalRefunded: { $sum: { $ifNull: ["$refundAmount", 0] } },
          netRevenue: {
            $sum: {
              $subtract: ["$amount", { $ifNull: ["$refundAmount", 0] }],
            },
          },
          transactionCount: { $sum: 1 },
        },
      },
    ]),
    Payment.aggregate([
      { $match: revenueMatch },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$paidAt",
              timezone: "+07:00",
            },
          },
          grossCollected: { $sum: "$amount" },
          totalRefunded: { $sum: { $ifNull: ["$refundAmount", 0] } },
          netRevenue: {
            $sum: {
              $subtract: ["$amount", { $ifNull: ["$refundAmount", 0] }],
            },
          },
          transactionCount: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Booking.aggregate([
      { $match: { createdAt: { $gte: rangeStart, $lte: rangeEnd } } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    Booking.aggregate([
      {
        $match: {
          status: "CONFIRMED",
          createdAt: { $gte: rangeStart, $lte: rangeEnd },
        },
      },
      {
        $group: {
          _id: "$courtId",
          bookingCount: { $sum: 1 },
          bookingValue: { $sum: "$totalPrice" },
        },
      },
      { $sort: { bookingCount: -1, bookingValue: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: Court.collection.name,
          localField: "_id",
          foreignField: "_id",
          as: "court",
        },
      },
      { $unwind: "$court" },
      {
        $project: {
          _id: 0,
          courtId: "$_id",
          name: "$court.name",
          region: "$court.region",
          courtType: "$court.courtType",
          pricePerHour: "$court.pricePerHour",
          bookingCount: 1,
          bookingValue: 1,
        },
      },
    ]),
    Booking.find({ status: "PENDING_APPROVAL" })
      .select(
        "courtId bookedBy type startTime endTime totalPrice status createdAt",
      )
      .populate("courtId", "name region courtType")
      .populate({
        path: "bookedBy",
        select: "userId",
        populate: { path: "userId", select: "name phone avatar" },
      })
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Match.find({ status: "DISPUTED" })
      .select(
        "teamAId teamBId courtId matchFormat startTime endTime location status result updatedAt",
      )
      .populate("teamAId", "name logo")
      .populate("teamBId", "name logo")
      .populate("courtId", "name")
      .sort({ updatedAt: -1 })
      .limit(5)
      .lean(),
  ]);

  let totalPlayers = 0;
  let activePlayers = 0;
  let lockedPlayers = 0;
  for (const row of playerCountsByStatus) {
    totalPlayers += row.count;
    if (row._id === "active") activePlayers += row.count;
    if (row._id === "suspended" || row._id === "banned") {
      lockedPlayers += row.count;
    }
  }

  const revenueRaw = revenueSummaryAgg[0] || {
    grossCollected: 0,
    totalRefunded: 0,
    netRevenue: 0,
    transactionCount: 0,
  };
  const revenueSummary = {
    grossCollected: revenueRaw.grossCollected,
    totalRefunded: revenueRaw.totalRefunded,
    netRevenue: revenueRaw.netRevenue,
    transactionCount: revenueRaw.transactionCount,
  };

  // Điền 0 cho các ngày không phát sinh giao dịch (giới hạn 90 ngày tránh phình mảng)
  const dailyMap = new Map(
    revenueByDayAgg.map((row) => [
      row._id,
      {
        date: row._id,
        grossCollected: row.grossCollected,
        totalRefunded: row.totalRefunded,
        netRevenue: row.netRevenue,
        transactionCount: row.transactionCount,
      },
    ]),
  );

  const startVnKey = toVnDateKey(rangeStart);
  const endVnKey = toVnDateKey(rangeEnd);
  const startDayMs = new Date(`${startVnKey}T00:00:00.000+07:00`).getTime();
  const endDayMs = new Date(`${endVnKey}T00:00:00.000+07:00`).getTime();
  const dayCount = Math.floor((endDayMs - startDayMs) / DAY_MS) + 1;

  let revenueByDay;
  if (dayCount <= MAX_ZERO_FILL_DAYS) {
    revenueByDay = [];
    for (let i = 0; i < dayCount; i += 1) {
      const dateKey = toVnDateKey(new Date(startDayMs + i * DAY_MS));
      revenueByDay.push(
        dailyMap.get(dateKey) || {
          date: dateKey,
          grossCollected: 0,
          totalRefunded: 0,
          netRevenue: 0,
          transactionCount: 0,
        },
      );
    }
  } else {
    revenueByDay = Array.from(dailyMap.values());
  }

  const bookingStatusMap = new Map(
    bookingsByStatusAgg.map((row) => [row._id, row.count]),
  );
  const bookingsByStatus = BOOKING_STATUSES.map((status) => ({
    status,
    count: bookingStatusMap.get(status) || 0,
  }));

  return {
    range: {
      period: appliedPeriod,
      from: startVnKey,
      to: endVnKey,
    },
    kpis: {
      revenue: revenueSummary,
      pendingBookings: pendingBookingsCount,
      disputedMatches: disputedMatchesCount,
      pendingCodPayments: pendingCodCount,
      totalPlayers,
      activePlayers,
      lockedPlayers,
      activeTeams,
      disbandedTeams,
      totalCourts,
      availableCourts,
    },
    charts: {
      revenueByDay,
      bookingsByStatus,
      topCourts: topCourtsAgg,
    },
    actionRequired: {
      pendingBookings: recentPendingBookings,
      disputedMatches: recentDisputedMatches,
    },
  };
};

// 2. Danh sách Player gom Account + User + Player + Team hiện tại (user:manage)
const getPlayersForAdmin = async (query = {}) => {
  const {
    search,
    status,
    position,
    skillLevel,
    isLookingForTeam,
    page = 1,
    limit = 12,
  } = query;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const playerRole = await getRoleByCode(SYSTEM_ROLE_CODES.PLAYER);
  const extraMatch = {};

  if (status) {
    const normalizedStatus = String(status).trim().toLowerCase();
    if (!ACCOUNT_STATUSES.includes(normalizedStatus)) {
      throw createServiceError(`Invalid status: ${normalizedStatus}`, 400);
    }
    extraMatch["account.status"] = normalizedStatus;
  }

  if (position) {
    const normalizedPos = String(position).trim().toUpperCase();
    if (!PLAYER_POSITIONS.includes(normalizedPos)) {
      throw createServiceError(`Invalid position: ${normalizedPos}`, 400);
    }
    extraMatch.$or = [
      { primaryPosition: normalizedPos },
      { secondaryPosition: normalizedPos },
    ];
  }

  if (skillLevel) {
    const normalizedSkill = String(skillLevel).trim().toUpperCase();
    if (!PLAYER_SKILL_LEVELS.includes(normalizedSkill)) {
      throw createServiceError(`Invalid skillLevel: ${normalizedSkill}`, 400);
    }
    extraMatch.skillLevel = normalizedSkill;
  }

  if (isLookingForTeam !== undefined && isLookingForTeam !== "") {
    extraMatch.isLookingForTeam =
      isLookingForTeam === true || isLookingForTeam === "true";
  }

  if (search && String(search).trim()) {
    const rx = new RegExp(escapeRegex(String(search).trim()), "i");
    const searchCond = {
      $or: [{ "user.name": rx }, { "user.phone": rx }, { "account.email": rx }],
    };
    if (extraMatch.$or) {
      extraMatch.$and = [{ $or: extraMatch.$or }, searchCond];
      delete extraMatch.$or;
    } else {
      extraMatch.$or = searchCond.$or;
    }
  }

  const pipeline = [
    ...buildPlayerMatchStages(playerRole._id),
    ...(Object.keys(extraMatch).length > 0 ? [{ $match: extraMatch }] : []),
    {
      $facet: {
        items: [
          { $sort: { "account.createdAt": -1, _id: -1 } },
          { $skip: skip },
          { $limit: limitNum },
          {
            $project: {
              _id: 1,
              userId: "$user._id",
              accountId: "$account._id",
              name: "$user.name",
              email: "$account.email",
              phone: { $ifNull: ["$user.phone", null] },
              avatar: { $ifNull: ["$user.avatar", null] },
              gender: { $ifNull: ["$user.gender", null] },
              dateOfBirth: { $ifNull: ["$user.dateOfBirth", null] },
              address: { $ifNull: ["$user.address", null] },
              status: "$account.status",
              accountCreatedAt: "$account.createdAt",
              primaryPosition: { $ifNull: ["$primaryPosition", null] },
              secondaryPosition: { $ifNull: ["$secondaryPosition", null] },
              skillLevel: { $ifNull: ["$skillLevel", null] },
              heightCm: { $ifNull: ["$heightCm", null] },
              weightKg: { $ifNull: ["$weightKg", null] },
              dominantHand: { $ifNull: ["$dominantHand", null] },
              preferredArea: { $ifNull: ["$preferredArea", null] },
              bio: { $ifNull: ["$bio", ""] },
              isLookingForTeam: { $ifNull: ["$isLookingForTeam", false] },
              ratingStats: 1,
              matchesPlayed: { $ifNull: ["$matchesPlayed", 0] },
              noShowCount: { $ifNull: ["$noShowCount", 0] },
              createdAt: 1,
            },
          },
        ],
        totalCount: [{ $count: "count" }],
      },
    },
  ];

  const [aggResult] = await Player.aggregate(pipeline);
  const rawItems = aggResult?.items || [];
  const total = aggResult?.totalCount?.[0]?.count || 0;

  // Đính kèm Team hiện tại cho các dòng trên trang hiện tại
  const playerIds = rawItems.map((item) => item._id);
  const teamMap = new Map();

  if (playerIds.length > 0) {
    const memberships = await TeamMember.find({ playerId: { $in: playerIds } })
      .select("playerId teamId roleId")
      .populate("teamId", "name logo status")
      .populate("roleId", "code")
      .lean();

    for (const m of memberships) {
      if (m.teamId) {
        teamMap.set(String(m.playerId), {
          _id: m.teamId._id,
          name: m.teamId.name,
          logo: m.teamId.logo || null,
          status: m.teamId.status,
          roleCode: m.roleId?.code || null,
        });
      }
    }
  }

  const items = rawItems.map((item) => ({
    ...item,
    currentTeam: teamMap.get(String(item._id)) || null,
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

// 3. Chi tiết 1 Player cho Modal xem full hồ sơ (user:manage)
const getPlayerDetailForAdmin = async (playerId) => {
  if (!mongoose.Types.ObjectId.isValid(playerId)) {
    throw createServiceError("Invalid player id", 400);
  }

  const player = await Player.findById(playerId)
    .populate({
      path: "userId",
      select: "accountId name phone avatar gender dateOfBirth address",
      populate: {
        path: "accountId",
        select: "email status roleId createdAt updatedAt",
        populate: { path: "roleId", select: "code scope" },
      },
    })
    .lean();

  if (!player || !player.userId || !player.userId.accountId) {
    throw createServiceError("Player not found", 404);
  }

  const user = player.userId;
  const account = user.accountId;

  if (account.roleId?.code !== SYSTEM_ROLE_CODES.PLAYER) {
    throw createServiceError("Target account is not a player", 403);
  }

  const [membership, bookingCount] = await Promise.all([
    TeamMember.findOne({ playerId: player._id })
      .select("teamId roleId")
      .populate("teamId", "name logo status")
      .populate("roleId", "code")
      .lean(),
    Booking.countDocuments({ bookedBy: player._id }),
  ]);

  const currentTeam = membership?.teamId
    ? {
        _id: membership.teamId._id,
        name: membership.teamId.name,
        logo: membership.teamId.logo || null,
        status: membership.teamId.status,
        roleCode: membership.roleId?.code || null,
      }
    : null;

  return {
    player: {
      ...formatPlayerRow(player, user, account, currentTeam),
      bookingCount,
    },
  };
};

// 4. Khóa / Mở khóa Account của Player (user:manage)
const updatePlayerAccountStatus = async (
  adminAccountId,
  playerId,
  payload = {},
) => {
  if (!mongoose.Types.ObjectId.isValid(playerId)) {
    throw createServiceError("Invalid player id", 400);
  }

  const nextStatus = String(payload.status || "")
    .trim()
    .toLowerCase();
  if (!ADMIN_SETTABLE_ACCOUNT_STATUSES.includes(nextStatus)) {
    throw createServiceError(
      `status must be one of: ${ADMIN_SETTABLE_ACCOUNT_STATUSES.join(", ")}`,
      400,
    );
  }

  const player = await Player.findById(playerId).select("userId").populate({
    path: "userId",
    select: "name accountId",
  });

  if (!player || !player.userId?.accountId) {
    throw createServiceError("Player not found", 404);
  }

  const account = await Account.findById(player.userId.accountId)
    .select("email status roleId updatedAt")
    .populate("roleId", "code");

  if (!account) {
    throw createServiceError("Linked account not found", 404);
  }
  if (String(account._id) === String(adminAccountId)) {
    throw createServiceError("Cannot change your own account status", 400);
  }
  if (account.roleId?.code !== SYSTEM_ROLE_CODES.PLAYER) {
    throw createServiceError(
      "Forbidden: cannot modify status of non-player accounts",
      403,
    );
  }

  const previousStatus = account.status;
  account.status = nextStatus;
  await account.save();

  return {
    playerId: player._id,
    name: player.userId.name,
    account: {
      _id: account._id,
      email: account.email,
      previousStatus,
      status: account.status,
      updatedAt: account.updatedAt,
    },
  };
};

// 5. Danh sách Team read-only kèm tổng số đội, sĩ số & Captain (team:manage)
const getTeamsForAdmin = async (query = {}) => {
  const {
    search,
    status,
    skillLevel,
    isRecruiting,
    page = 1,
    limit = 12,
  } = query;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const filter = {};

  if (status) {
    const normalizedStatus = String(status).trim().toUpperCase();
    if (!TEAM_STATUSES.includes(normalizedStatus)) {
      throw createServiceError(`Invalid status: ${normalizedStatus}`, 400);
    }
    filter.status = normalizedStatus;
  }

  if (skillLevel) {
    const normalizedSkill = String(skillLevel).trim().toUpperCase();
    if (!SKILL_LEVELS.includes(normalizedSkill)) {
      throw createServiceError(`Invalid skillLevel: ${normalizedSkill}`, 400);
    }
    filter.skillLevel = normalizedSkill;
  }

  if (isRecruiting !== undefined && isRecruiting !== "") {
    filter.isRecruiting = isRecruiting === true || isRecruiting === "true";
  }

  if (search && String(search).trim()) {
    const rx = new RegExp(escapeRegex(String(search).trim()), "i");
    filter.$or = [{ name: rx }, { "area.province": rx }, { "area.city": rx }];
  }

  const captainRole = await getRoleByCode(TEAM_ROLE_CODES.CAPTAIN);

  const [teams, total, activeTeams, disbandedTeams] = await Promise.all([
    Team.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
    Team.countDocuments(filter),
    Team.countDocuments({ status: "ACTIVE" }),
    Team.countDocuments({ status: "DISBANDED" }),
  ]);

  const teamIds = teams.map((t) => t._id);
  const memberCountMap = new Map();
  const captainMap = new Map();

  if (teamIds.length > 0) {
    const [countsAgg, captains] = await Promise.all([
      TeamMember.aggregate([
        { $match: { teamId: { $in: teamIds } } },
        { $group: { _id: "$teamId", count: { $sum: 1 } } },
      ]),
      TeamMember.find({
        teamId: { $in: teamIds },
        roleId: captainRole._id,
      })
        .select("teamId playerId")
        .populate({
          path: "playerId",
          select: "userId",
          populate: { path: "userId", select: "name avatar phone" },
        })
        .lean(),
    ]);

    for (const row of countsAgg) {
      memberCountMap.set(String(row._id), row.count);
    }

    for (const cap of captains) {
      const user = cap.playerId?.userId;
      captainMap.set(String(cap.teamId), {
        playerId: cap.playerId?._id || null,
        name: user?.name || null,
        avatar: user?.avatar || null,
        phone: user?.phone || null,
      });
    }
  }

  const items = teams.map((team) => ({
    ...team,
    memberCount: memberCountMap.get(String(team._id)) || 0,
    captain: captainMap.get(String(team._id)) || null,
  }));

  return {
    summary: {
      totalTeams: activeTeams + disbandedTeams,
      activeTeams,
      disbandedTeams,
    },
    items,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  };
};

export {
  getDashboardStats,
  getPlayersForAdmin,
  getPlayerDetailForAdmin,
  updatePlayerAccountStatus,
  getTeamsForAdmin,
};
