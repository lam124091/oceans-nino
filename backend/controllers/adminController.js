import * as adminService from "../services/adminService.js";
import sendErrorResponse from "../utils/sendErrorResponse.js";

const getDashboardStats = async (req, res) => {
  try {
    const data = await adminService.getDashboardStats(req.query);
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return sendErrorResponse(res, error, "Admin dashboard error:");
  }
};

const getPlayers = async (req, res) => {
  try {
    const data = await adminService.getPlayersForAdmin(req.query);
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return sendErrorResponse(res, error, "Admin get players error:");
  }
};

const getPlayerById = async (req, res) => {
  try {
    const data = await adminService.getPlayerDetailForAdmin(
      req.params.playerId,
    );
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return sendErrorResponse(res, error, "Admin get player detail error:");
  }
};

const updatePlayerStatus = async (req, res) => {
  try {
    const data = await adminService.updatePlayerAccountStatus(
      req.accountId,
      req.params.playerId,
      req.body || {},
    );
    return res.status(200).json({
      success: true,
      message: `Player account status updated to "${data.account.status}"`,
      ...data,
    });
  } catch (error) {
    return sendErrorResponse(res, error, "Admin update player status error:");
  }
};

const getTeams = async (req, res) => {
  try {
    const data = await adminService.getTeamsForAdmin(req.query);
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return sendErrorResponse(res, error, "Admin get teams error:");
  }
};

export {
  getDashboardStats,
  getPlayers,
  getPlayerById,
  updatePlayerStatus,
  getTeams,
};
