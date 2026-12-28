import * as teamRequestService from "../services/teamRequestService.js";
import sendErrorResponse from "../utils/sendErrorResponse.js";

const createJoinRequest = async (req, res) => {
  try {
    const request = await teamRequestService.createJoinRequest(
      req.accountId,
      req.params.teamId,
      req.body || {},
    );
    return res.status(201).json({
      success: true,
      message: "Join request sent successfully",
      request,
    });
  } catch (error) {
    return sendErrorResponse(res, error, "TeamRequest error:");
  }
};

const invitePlayer = async (req, res) => {
  try {
    const request = await teamRequestService.invitePlayer(
      req.playerId,
      req.params.teamId,
      req.body || {},
    );
    return res.status(201).json({
      success: true,
      message: "Invitation sent successfully",
      request,
    });
  } catch (error) {
    return sendErrorResponse(res, error, "TeamRequest error:");
  }
};

const getTeamRequests = async (req, res) => {
  try {
    const data = await teamRequestService.getTeamRequests(
      req.params.teamId,
      req.query,
    );
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return sendErrorResponse(res, error, "TeamRequest error:");
  }
};

const getMyTeamRequests = async (req, res) => {
  try {
    const data = await teamRequestService.getMyTeamRequests(
      req.accountId,
      req.query,
    );
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return sendErrorResponse(res, error, "TeamRequest error:");
  }
};

const respondToTeamRequest = async (req, res) => {
  try {
    const data = await teamRequestService.respondToTeamRequest(
      req.accountId,
      req.params.id,
      req.body || {},
    );
    return res.status(200).json({
      success: true,
      message: `Team request ${data.request.status.toLowerCase()} successfully`,
      ...data,
    });
  } catch (error) {
    return sendErrorResponse(res, error, "TeamRequest error:");
  }
};

export {
  createJoinRequest,
  invitePlayer,
  getTeamRequests,
  getMyTeamRequests,
  respondToTeamRequest,
};
