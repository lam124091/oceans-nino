import mongoose from "mongoose";

import { ROLE_SCOPE, TEAM_ROLE_CODES } from "../constants/enums.js";
import Account from "../models/account.model.js";
import Player from "../models/player.model.js";
import TeamMember from "../models/team-member.model.js";
import User from "../models/user.model.js";
import createServiceError from "../utils/createServiceError.js";

const requireTeamPermission = (permissionCode) => {
  // Chuẩn hóa một lần lúc khởi tạo route để so sánh permission không phân biệt hoa/thường.
  const normalizedCode = permissionCode.trim().toLowerCase();

  return async (req, res, next) => {
    try {
      // verifyToken đã giải mã JWT và gắn accountId vào req.
      if (!req.accountId) {
        throw createServiceError("Unauthorized: missing account identity", 401);
      }

      // Middleware này dùng cho route có dạng /teams/:teamId/... để chỉ kiểm tra quyền trong đúng đội.
      const { teamId } = req.params;
      if (!teamId || !mongoose.Types.ObjectId.isValid(teamId)) {
        throw createServiceError("A valid teamId is required", 400);
      }

      // Chỉ tài khoản đang hoạt động mới được đi tiếp vào các API cần quyền đội.
      const account = await Account.findById(req.accountId);
      if (!account) {
        throw createServiceError("Unauthorized: account not found", 401);
      }
      if (account.status !== "active") {
        throw createServiceError(
          `Forbidden: account is ${account.status}`,
          403,
        );
      }

      // TeamMember lưu playerId chứ không lưu accountId, nên đi qua User để tìm hồ sơ Player.
      const user = await User.findOne({ accountId: account._id });
      const player = user
        ? await Player.findOne({ userId: user._id })
        : null;
      if (!player) {
        throw createServiceError("Forbidden: player profile not found", 403);
      }

      // Tìm membership theo cả teamId và playerId, đồng thời nạp role cùng permissions để kiểm tra.
      const teamMember = await TeamMember.findOne({
        teamId,
        playerId: player._id,
      }).populate({
        path: "roleId",
        populate: {
          path: "permissions",
          select: "code scope",
        },
      });

      // Chặn role sai scope hoặc role hệ thống; quyền ở đây phải thuộc TEAM_CAPTAIN / TEAM_MEMBER.
      const role = teamMember?.roleId;
      if (
        !role ||
        role.scope !== ROLE_SCOPE.TEAM ||
        ![TEAM_ROLE_CODES.CAPTAIN, TEAM_ROLE_CODES.MEMBER].includes(role.code)
      ) {
        throw createServiceError("Forbidden: team membership required", 403);
      }

      // Kiểm tra đúng permission được yêu cầu và bảo đảm permission đó cũng thuộc scope TEAM.
      const hasPermission = role.permissions?.some(
        (permission) =>
          permission &&
          permission.scope === ROLE_SCOPE.TEAM &&
          permission.code === normalizedCode,
      );
      if (!hasPermission) {
        throw createServiceError(
          `Forbidden: missing team permission "${normalizedCode}"`,
          403,
        );
      }

      // Để controller/service phía sau tái sử dụng dữ liệu đã truy vấn mà không cần truy vấn lại.
      req.account = account;
      req.player = player;
      req.teamMember = teamMember;
      req.role = role;
      return next();
    } catch (error) {
      // Service error giữ statusCode/code; lỗi ngoài dự kiến được trả về 500 thay vì giả thành 403.
      return res.status(error.statusCode || 500).json({
        success: false,
        message: error.message,
        ...(error.code && { code: error.code }),
      });
    }
  };
};

export default requireTeamPermission;
