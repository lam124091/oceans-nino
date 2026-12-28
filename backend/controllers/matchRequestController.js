import * as matchRequestService from "../services/matchRequestService.js";
import sendErrorResponse from "../utils/sendErrorResponse.js";

const createMatchRequest = async (req, res) => {
  try {
    const data = await matchRequestService.createMatchRequest(
      req.playerId,
      req.params.teamId,
      req.body || {},
    );
    return res.status(201).json({
      success: true,
      message: "Match request created successfully",
      ...data,
    });
  } catch (error) {
    return sendErrorResponse(res, error, "MatchRequest error:");
  }
};

const publishMatchRequest = async (req, res) => {
  try {
    const data = await matchRequestService.publishMatchRequest(
      req.accountId,
      req.params.id,
    );
    return res.status(200).json({
      success: true,
      message: "Match request published successfully",
      ...data,
    });
  } catch (error) {
    return sendErrorResponse(res, error, "MatchRequest error:");
  }
};

const cancelMatchRequest = async (req, res) => {
  try {
    const data = await matchRequestService.cancelMatchRequest(
      req.accountId,
      req.params.id,
    );
    return res.status(200).json({
      success: true,
      message: "Match request cancelled successfully",
      ...data,
    });
  } catch (error) {
    return sendErrorResponse(res, error, "MatchRequest error:");
  }
};

const getPublicMatchRequests = async (req, res) => {
  try {
    const data = await matchRequestService.getPublicMatchRequests(req.query);
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return sendErrorResponse(res, error, "MatchRequest error:");
  }
};

const getPublicMatchRequestById = async (req, res) => {
  try {
    const data = await matchRequestService.getPublicMatchRequestById(
      req.params.id,
    );
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return sendErrorResponse(res, error, "MatchRequest error:");
  }
};

const getTeamMatchRequests = async (req, res) => {
  try {
    const data = await matchRequestService.getTeamMatchRequests(
      req.params.teamId,
      req.query,
    );
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return sendErrorResponse(res, error, "MatchRequest error:");
  }
};

const getMatchRequestById = async (req, res) => {
  try {
    const data = await matchRequestService.getMatchRequestById(
      req.accountId,
      req.params.id,
    );
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return sendErrorResponse(res, error, "MatchRequest error:");
  }
};

export {
  createMatchRequest,
  publishMatchRequest,
  cancelMatchRequest,
  getPublicMatchRequests,
  getPublicMatchRequestById,
  getTeamMatchRequests,
  getMatchRequestById,
};
