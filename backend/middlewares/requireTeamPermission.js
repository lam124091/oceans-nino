import mongoose from "mongoose";

import TeamMember from "../models/team-member.model.js";
import * as playerService from "../services/playerService.js";

// Check Team-Scoped RBAC - Có quyền gì trong đội này (nếu đã gia nhập đội - scope: "TEAM")
// sửa đội (team:update), kick người (team:manage_members), nhường băng đội trưởng (team:transfer_captain), rời đội (team:leave).
const requireTeamPermission = (permissionCode) => {
  const normalizedCode = String(permissionCode || "")
    .trim()
    .toLowerCase();

  return async (req, res, next) => {
    try {
      const accountId = req.accountId;
      if (!accountId) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized: missing account identity",
        });
      }

      const teamId = req.params.teamId || req.body?.teamId;
      if (!teamId || !mongoose.Types.ObjectId.isValid(teamId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid or missing teamId",
        });
      }

      const playerId = await playerService.getPlayerIdByAccountId(accountId);

      const member = await TeamMember.findOne({ teamId, playerId }).populate({
        path: "roleId",
        populate: {
          path: "permissions",
          select: "code scope",
        },
      });

      if (!member) {
        return res.status(403).json({
          success: false,
          message: "Forbidden: you are not a member of this team",
        });
      }

      const role = member.roleId;
      if (!role || role.scope !== "TEAM") {
        return res.status(403).json({
          success: false,
          message: "Forbidden: invalid team role",
        });
      }

      const hasPermission = role.permissions?.some(
        (perm) => perm && perm.scope === "TEAM" && perm.code === normalizedCode,
      );

      if (!hasPermission) {
        return res.status(403).json({
          success: false,
          message: `Forbidden: missing team permission "${normalizedCode}"`,
        });
      }

      req.playerId = playerId;
      req.teamMember = member;
      req.teamRole = role;

      return next();
    } catch (error) {
      const statusCode = error.statusCode || 500;
      return res.status(statusCode).json({
        success: false,
        message: error.message || "Internal server error",
      });
    }
  };
};

export default requireTeamPermission;
