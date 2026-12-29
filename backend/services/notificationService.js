import mongoose from "mongoose";

import { ROLE_SCOPE, TEAM_ROLE_CODES } from "../constants/enums.js";
import Notification from "../models/notification.model.js";
import Player from "../models/player.model.js";
import Role from "../models/role.model.js";
import TeamMember from "../models/team-member.model.js";

import "../models/user.model.js";

import createServiceError from "../utils/createServiceError.js";

const isValidId = (id) => Boolean(id && mongoose.Types.ObjectId.isValid(id));

// Helper gốc: tạo 1 thông báo (nhận Account ID & User ID)
const notify = async ({
  recipientId,
  actorId = null,
  type,
  title,
  message,
  targetType = "SYSTEM",
  targetId = null,
  actionUrl = "",
  dedupeKey = "",
}) => {
  try {
    if (!isValidId(recipientId)) return null;

    const doc = {
      recipientId,
      actorId: isValidId(actorId) ? actorId : null,
      type,
      title: String(title || "")
        .trim()
        .slice(0, 120),
      message: String(message || "")
        .trim()
        .slice(0, 500),
      targetType,
      targetId: isValidId(targetId) ? targetId : null,
      actionUrl: String(actionUrl || "")
        .trim()
        .slice(0, 300),
    };

    // Chỉ gán dedupeKey khi có giá trị, tuyệt đối không truyền null
    const trimmedKey = String(dedupeKey || "").trim();
    if (trimmedKey) {
      doc.dedupeKey = trimmedKey;
    }

    return await Notification.create(doc);
  } catch (error) {
    // Trùng dedupeKey (vd: unlike rồi like lại) thì bỏ qua nhẹ nhàng
    if (error?.code === 11000) return null;
    console.error("Notify error:", error.message);
    return null;
  }
};

// Helper tiện lợi cho các service đang cầm playerId (tự quy đổi sang Account/User & bỏ qua tự gửi cho mình)
const notifyByPlayerId = async ({
  recipientPlayerId,
  actorPlayerId = null,
  actorId = undefined,
  type,
  title,
  message,
  targetType = "SYSTEM",
  targetId = null,
  actionUrl = "",
  dedupeKey = "",
}) => {
  try {
    if (!isValidId(recipientPlayerId)) return null;
    if (actorPlayerId && String(recipientPlayerId) === String(actorPlayerId)) {
      return null;
    }

    const recipient = await Player.findById(recipientPlayerId)
      .select("accountId")
      .lean();
    if (!recipient?.accountId) return null;

    let resolvedActorId = actorId ?? null;
    if (actorId === undefined && isValidId(actorPlayerId)) {
      const actor = await Player.findById(actorPlayerId)
        .select("userId")
        .lean();
      resolvedActorId = actor?.userId || null;
    }

    return await notify({
      recipientId: recipient.accountId,
      actorId: resolvedActorId,
      type,
      title,
      message,
      targetType,
      targetId,
      actionUrl,
      dedupeKey,
    });
  } catch (error) {
    console.error("notifyByPlayerId error:", error.message);
    return null;
  }
};

// Lấy playerId của Captain hiện tại trong đội (dùng chung cho xin vào đội & chốt kèo)
const getTeamCaptainPlayerId = async (teamId) => {
  if (!isValidId(teamId)) return null;
  const captainRole = await Role.findOne({
    code: TEAM_ROLE_CODES.CAPTAIN,
    scope: ROLE_SCOPE.TEAM,
  })
    .select("_id")
    .lean();
  if (!captainRole) return null;

  const member = await TeamMember.findOne({
    teamId,
    roleId: captainRole._id,
  })
    .select("playerId")
    .lean();
  return member?.playerId || null;
};

// 1. Lấy danh sách thông báo của tài khoản đang đăng nhập
const getMyNotifications = async (accountId, query = {}) => {
  const pageNum = Math.max(1, Number(query.page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(query.limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const filter = { recipientId: accountId };
  if (String(query.unreadOnly).toLowerCase() === "true") {
    filter.isRead = false;
  }

  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .populate("actorId", "name avatar")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipientId: accountId, isRead: false }),
  ]);

  return {
    items,
    unreadCount,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  };
};

// 2. Đếm số thông báo chưa đọc (badge đỏ trên chuông)
const getUnreadCount = async (accountId) => {
  const unreadCount = await Notification.countDocuments({
    recipientId: accountId,
    isRead: false,
  });
  return { unreadCount };
};

// 3. Đánh dấu 1 thông báo đã đọc
const markAsRead = async (accountId, notificationId) => {
  if (!isValidId(notificationId)) {
    throw createServiceError("Invalid notification id", 400);
  }

  const notification = await Notification.findOne({
    _id: notificationId,
    recipientId: accountId,
  });
  if (!notification) {
    throw createServiceError("Notification not found", 404);
  }

  if (!notification.isRead) {
    notification.isRead = true;
    notification.readAt = new Date();
    await notification.save();
  }

  return { notification };
};

// 4. Đánh dấu tất cả thông báo đã đọc
const markAllAsRead = async (accountId) => {
  const result = await Notification.updateMany(
    { recipientId: accountId, isRead: false },
    { $set: { isRead: true, readAt: new Date() } },
  );
  return { modifiedCount: result.modifiedCount ?? 0 };
};

export {
  notify,
  notifyByPlayerId,
  getTeamCaptainPlayerId,
  getMyNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
};
