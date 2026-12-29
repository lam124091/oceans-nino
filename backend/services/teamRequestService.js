import mongoose from "mongoose";

import {
  TEAM_REQUEST_STATUSES,
  TEAM_REQUEST_TYPES,
} from "../constants/enums.js";
import Player from "../models/player.model.js";
import Role from "../models/role.model.js";
import TeamMember from "../models/team-member.model.js";
import TeamRequest from "../models/team-request.model.js";
import Team from "../models/team.model.js";
import createServiceError from "../utils/createServiceError.js";
import {
  getTeamCaptainPlayerId,
  notifyByPlayerId,
} from "./notificationService.js";
import * as playerService from "./playerService.js";

const ACTION_TO_STATUS = {
  ACCEPT: "ACCEPTED",
  REJECT: "REJECTED",
  CANCEL: "CANCELLED",
};
const INVITE_EXPIRES_MS = 7 * 24 * 60 * 60 * 1000; // 7 ngày

const hasTeamPermission = async (
  teamId,
  playerId,
  permissionCode,
  session = null,
) => {
  const member = await TeamMember.findOne({ teamId, playerId })
    .populate({
      path: "roleId",
      populate: {
        path: "permissions",
        select: "code scope",
      },
    })
    .session(session);

  const role = member?.roleId;
  if (!role || role.scope !== "TEAM") {
    return false;
  }

  return Boolean(
    role.permissions?.some(
      (perm) => perm && perm.scope === "TEAM" && perm.code === permissionCode,
    ),
  );
};

// 1. Player chủ động gửi đơn xin vào đội (JOIN_REQUEST)
const createJoinRequest = async (accountId, teamId, payload = {}) => {
  if (!teamId || !mongoose.Types.ObjectId.isValid(teamId)) {
    throw createServiceError("Invalid teamId", 400);
  }

  const playerId = await playerService.getPlayerIdByAccountId(accountId);

  const team = await Team.findById(teamId).select("_id status isRecruiting");
  if (!team || team.status !== "ACTIVE") {
    throw createServiceError("Active team not found", 404);
  }
  if (!team.isRecruiting) {
    throw createServiceError(
      "This team is not currently recruiting new members",
      400,
    );
  }

  const existingMembership = await TeamMember.findOne({ playerId }).select(
    "_id",
  );
  if (existingMembership) {
    throw createServiceError(
      "You already belong to a team. Leave or disband your current team first.",
      409,
    );
  }

  // Tránh tạo song song khi đã có lời mời từ chính đội này
  const pendingInvite = await TeamRequest.findOne({
    teamId,
    playerId,
    type: "INVITE",
    status: "PENDING",
  }).select("_id expiresAt");
  if (
    pendingInvite &&
    (!pendingInvite.expiresAt || pendingInvite.expiresAt > new Date())
  ) {
    throw createServiceError(
      "You already have a pending invitation from this team. Please respond to it instead.",
      409,
    );
  }

  try {
    const request = await TeamRequest.create({
      teamId,
      playerId,
      type: "JOIN_REQUEST",
      invitedBy: null,
      message: String(payload.message || "").trim(),
      status: "PENDING",
      expiresAt: null,
    });

    const captainPlayerId = await getTeamCaptainPlayerId(teamId);
    if (captainPlayerId) {
      await notifyByPlayerId({
        recipientPlayerId: captainPlayerId,
        actorPlayerId: playerId,
        type: "TEAM_JOIN_REQUEST_RECEIVED",
        title: "Có yêu cầu xin vào đội",
        message: "Một người chơi vừa gửi yêu cầu gia nhập đội của bạn.",
        targetType: "TEAM_REQUEST",
        targetId: request._id,
        actionUrl: `/teams/${teamId}?tab=requests`,
      });
    }

    return request;
  } catch (error) {
    if (error.code === 11000) {
      throw createServiceError(
        "You already have a pending join request for this team",
        409,
      );
    }
    if (error.name === "ValidationError" || error.name === "CastError") {
      throw createServiceError(error.message, 400);
    }
    throw error;
  }
};

// 2. Captain chủ động mời Player tự do vào đội (INVITE)
const invitePlayer = async (captainPlayerId, teamId, payload = {}) => {
  const { playerId: targetPlayerId, message = "" } = payload;

  if (!teamId || !mongoose.Types.ObjectId.isValid(teamId)) {
    throw createServiceError("Invalid teamId", 400);
  }
  if (!targetPlayerId || !mongoose.Types.ObjectId.isValid(targetPlayerId)) {
    throw createServiceError("Valid playerId is required", 400);
  }
  if (String(targetPlayerId) === String(captainPlayerId)) {
    throw createServiceError("You cannot invite yourself", 400);
  }

  const [team, targetPlayer, existingMembership] = await Promise.all([
    Team.findById(teamId).select("_id status"),
    Player.findById(targetPlayerId).select("_id"),
    TeamMember.findOne({ playerId: targetPlayerId }).select("_id"),
  ]);

  if (!team || team.status !== "ACTIVE") {
    throw createServiceError("Active team not found", 404);
  }
  if (!targetPlayer) {
    throw createServiceError("Player not found", 404);
  }
  if (existingMembership) {
    throw createServiceError("This player already belongs to a team", 409);
  }

  // Tránh mời trùng khi player đã chủ động nộp đơn xin vào đội
  const pendingJoinRequest = await TeamRequest.findOne({
    teamId,
    playerId: targetPlayerId,
    type: "JOIN_REQUEST",
    status: "PENDING",
  }).select("_id");
  if (pendingJoinRequest) {
    throw createServiceError(
      "This player already has a pending join request. Please approve it instead.",
      409,
    );
  }

  try {
    const request = await TeamRequest.create({
      teamId,
      playerId: targetPlayerId,
      type: "INVITE",
      invitedBy: captainPlayerId,
      message: String(message || "").trim(),
      status: "PENDING",
      expiresAt: new Date(Date.now() + INVITE_EXPIRES_MS),
    });

    // TODO: bắn Notification TEAM_INVITE_RECEIVED cho player được mời

    return request;
  } catch (error) {
    if (error.code === 11000) {
      throw createServiceError(
        "A pending invitation already exists for this player",
        409,
      );
    }
    if (error.name === "ValidationError" || error.name === "CastError") {
      throw createServiceError(error.message, 400);
    }
    throw error;
  }
};

// 3. Captain xem danh sách đơn xin vào / lời mời đã gửi của đội
const getTeamRequests = async (teamId, query = {}) => {
  if (!teamId || !mongoose.Types.ObjectId.isValid(teamId)) {
    throw createServiceError("Invalid teamId", 400);
  }

  const { type, status, page = 1, limit = 20 } = query;
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const filter = { teamId };
  if (type) {
    const normalizedType = String(type).trim().toUpperCase();
    if (!TEAM_REQUEST_TYPES.includes(normalizedType)) {
      throw createServiceError(`Invalid type: ${normalizedType}`, 400);
    }
    filter.type = normalizedType;
  }
  if (status) {
    const normalizedStatus = String(status).trim().toUpperCase();
    if (!TEAM_REQUEST_STATUSES.includes(normalizedStatus)) {
      throw createServiceError(`Invalid status: ${normalizedStatus}`, 400);
    }
    filter.status = normalizedStatus;
  }

  const [items, total] = await Promise.all([
    TeamRequest.find(filter)
      .populate({
        path: "playerId",
        select:
          "userId primaryPosition secondaryPosition skillLevel heightCm ratingStats isLookingForTeam",
        populate: {
          path: "userId",
          select: "-phone -accountId",
        },
      })
      .populate({
        path: "invitedBy",
        select: "userId",
        populate: {
          path: "userId",
          select: "name avatar",
        },
      })
      .populate({
        path: "respondedBy",
        select: "userId",
        populate: {
          path: "userId",
          select: "name avatar",
        },
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    TeamRequest.countDocuments(filter),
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

// 4. Player xem danh sách đơn mình đã gửi & lời mời mình nhận được
const getMyTeamRequests = async (accountId, query = {}) => {
  const playerId = await playerService.getPlayerIdByAccountId(accountId);

  const { type, status, page = 1, limit = 20 } = query;
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const filter = { playerId };
  if (type) {
    const normalizedType = String(type).trim().toUpperCase();
    if (!TEAM_REQUEST_TYPES.includes(normalizedType)) {
      throw createServiceError(`Invalid type: ${normalizedType}`, 400);
    }
    filter.type = normalizedType;
  }
  if (status) {
    const normalizedStatus = String(status).trim().toUpperCase();
    if (!TEAM_REQUEST_STATUSES.includes(normalizedStatus)) {
      throw createServiceError(`Invalid status: ${normalizedStatus}`, 400);
    }
    filter.status = normalizedStatus;
  }

  const [items, total] = await Promise.all([
    TeamRequest.find(filter)
      .populate("teamId", "name logo area isRecruiting status")
      .populate({
        path: "invitedBy",
        select: "userId",
        populate: {
          path: "userId",
          select: "name avatar",
        },
      })
      .populate({
        path: "respondedBy",
        select: "userId",
        populate: {
          path: "userId",
          select: "name avatar",
        },
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    TeamRequest.countDocuments(filter),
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

// 5. Phản hồi đơn / lời mời: ACCEPT | REJECT | CANCEL
const respondToTeamRequest = async (accountId, requestId, payload = {}) => {
  if (!requestId || !mongoose.Types.ObjectId.isValid(requestId)) {
    throw createServiceError("Invalid team request id", 400);
  }

  const action = String(payload.action || "")
    .trim()
    .toUpperCase();
  const nextStatus = ACTION_TO_STATUS[action];
  if (!nextStatus) {
    throw createServiceError(
      "action must be one of: ACCEPT, REJECT, CANCEL",
      400,
    );
  }

  const actorPlayerId = await playerService.getPlayerIdByAccountId(accountId);
  const session = await mongoose.startSession();

  try {
    let result = null;

    await session.withTransaction(async () => {
      const request = await TeamRequest.findById(requestId).session(session);
      if (!request) {
        throw createServiceError("Team request not found", 404);
      }

      if (request.status !== "PENDING") {
        throw createServiceError(
          `Request has already been ${request.status.toLowerCase()}`,
          400,
        );
      }

      const isOwnerPlayer = String(request.playerId) === String(actorPlayerId);

      // Phân quyền theo đúng chiều JOIN_REQUEST vs INVITE
      if (request.type === "JOIN_REQUEST") {
        if (action === "CANCEL") {
          if (!isOwnerPlayer) {
            throw createServiceError(
              "Forbidden: only the applicant can cancel this join request",
              403,
            );
          }
        } else {
          const canApprove = await hasTeamPermission(
            request.teamId,
            actorPlayerId,
            "team:approve_request",
            session,
          );
          if (!canApprove) {
            throw createServiceError(
              'Forbidden: missing team permission "team:approve_request"',
              403,
            );
          }
        }
      } else {
        // request.type === "INVITE"
        if (action === "CANCEL") {
          const canInvite = await hasTeamPermission(
            request.teamId,
            actorPlayerId,
            "team:invite_player",
            session,
          );
          if (!canInvite) {
            throw createServiceError(
              'Forbidden: missing team permission "team:invite_player"',
              403,
            );
          }
        } else if (!isOwnerPlayer) {
          throw createServiceError(
            "Forbidden: only the invited player can accept or reject this invitation",
            403,
          );
        }
      }

      const now = new Date();

      // Nhánh REJECT hoặc CANCEL
      if (action !== "ACCEPT") {
        const updatedRequest = await TeamRequest.findOneAndUpdate(
          { _id: request._id, status: "PENDING" },
          {
            $set: {
              status: nextStatus,
              respondedBy: actorPlayerId,
              respondedAt: now,
            },
          },
          { new: true, session },
        );

        if (!updatedRequest) {
          throw createServiceError("Request status changed, please retry", 409);
        }

        result = {
          request: updatedRequest,
          membership: null,
          autoCancelledCount: 0,
        };
        return;
      }

      // Nhánh ACCEPT
      if (request.expiresAt && request.expiresAt <= now) {
        throw createServiceError("This invitation has expired", 400);
      }

      const team = await Team.findById(request.teamId)
        .select("_id status")
        .session(session);
      if (!team || team.status !== "ACTIVE") {
        throw createServiceError("Team is no longer active", 400);
      }

      // Chặn trường hợp player đã vào đội khác trước đó
      const existingMembership = await TeamMember.findOne({
        playerId: request.playerId,
      }).session(session);
      if (existingMembership) {
        throw createServiceError("Player already belongs to a team", 409);
      }

      const memberRole = await Role.findOne({
        code: "TEAM_MEMBER",
        scope: "TEAM",
      }).session(session);
      if (!memberRole) {
        throw createServiceError(
          'Team role "TEAM_MEMBER" not found. Please run seedRbac.js first.',
          500,
        );
      }

      const updatedRequest = await TeamRequest.findOneAndUpdate(
        { _id: request._id, status: "PENDING" },
        {
          $set: {
            status: "ACCEPTED",
            respondedBy: actorPlayerId,
            respondedAt: now,
          },
        },
        { new: true, session },
      );
      if (!updatedRequest) {
        throw createServiceError("Request status changed, please retry", 409);
      }

      // DB tự khóa thêm lớp nữa nhờ unique: true trên TeamMember.playerId
      const [membership] = await TeamMember.create(
        [
          {
            teamId: request.teamId,
            playerId: request.playerId,
            roleId: memberRole._id,
          },
        ],
        { session },
      );

      // Tự hủy toàn bộ đơn / lời mời PENDING còn lại của player (hệ thống hủy -> respondedBy: null)
      const cancelRes = await TeamRequest.updateMany(
        {
          playerId: request.playerId,
          status: "PENDING",
          _id: { $ne: request._id },
        },
        {
          $set: {
            status: "CANCELLED",
            respondedBy: null,
            respondedAt: now,
          },
        },
        { session },
      );

      // Tắt cờ Free Agent
      await Player.findByIdAndUpdate(
        request.playerId,
        { $set: { isLookingForTeam: false } },
        { session },
      );

      result = {
        request: updatedRequest,
        membership,
        autoCancelledCount: cancelRes.modifiedCount || 0,
      };
    });

    // TODO: bắn Notification TEAM_JOIN_ACCEPTED / TEAM_JOIN_REJECTED tương ứng

    return result;
  } catch (error) {
    if (error.code === 11000) {
      throw createServiceError("Player already belongs to a team", 409);
    }
    if (error.name === "ValidationError" || error.name === "CastError") {
      throw createServiceError(error.message, 400);
    }
    throw error;
  } finally {
    await session.endSession();
  }
};

export {
  createJoinRequest,
  invitePlayer,
  getTeamRequests,
  getMyTeamRequests,
  respondToTeamRequest,
};
