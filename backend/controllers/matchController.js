import * as matchService from "../services/matchService.js";
import sendErrorResponse from "../utils/sendErrorResponse.js";

const submitMatchResult = async (req, res) => {
  try {
    const data = await matchService.submitMatchResult(
      req.accountId,
      req.params.id,
      req.body || {},
    );
    return res.status(200).json({
      success: true,
      message: `Match result submitted (${data.match.status})`,
      ...data,
    });
  } catch (error) {
    return sendErrorResponse(res, error, "Match error:");
  }
};

const resolveMatchResult = async (req, res) => {
  try {
    const data = await matchService.resolveMatchResult(
      req.accountId,
      req.params.id,
      req.body || {},
    );
    return res.status(200).json({
      success: true,
      message: "Match result resolved by admin",
      ...data,
    });
  } catch (error) {
    return sendErrorResponse(res, error, "Match error:");
  }
};

const cancelMatch = async (req, res) => {
  try {
    const data = await matchService.cancelMatch(req.accountId, req.params.id, {
      reason: req.body?.reason,
      isAdmin: false,
    });
    return res.status(200).json({
      success: true,
      message: "Match cancelled successfully",
      ...data,
    });
  } catch (error) {
    return sendErrorResponse(res, error, "Match error:");
  }
};

const cancelMatchByAdmin = async (req, res) => {
  try {
    const data = await matchService.cancelMatch(req.accountId, req.params.id, {
      reason: req.body?.reason,
      isAdmin: true,
    });
    return res.status(200).json({
      success: true,
      message: "Match cancelled by admin",
      ...data,
    });
  } catch (error) {
    return sendErrorResponse(res, error, "Match error:");
  }
};

const getMatches = async (req, res) => {
  try {
    const data = await matchService.getMatches(req.query);
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return sendErrorResponse(res, error, "Match error:");
  }
};

const getAllMatchesForAdmin = async (req, res) => {
  try {
    const data = await matchService.getMatches(req.query, { isAdmin: true });
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return sendErrorResponse(res, error, "Match error:");
  }
};

const getTeamMatches = async (req, res) => {
  try {
    const data = await matchService.getTeamMatches(
      req.params.teamId,
      req.query,
    );
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return sendErrorResponse(res, error, "Match error:");
  }
};

const getMatchById = async (req, res) => {
  try {
    const data = await matchService.getMatchById(req.params.id);
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return sendErrorResponse(res, error, "Match error:");
  }
};

export {
  submitMatchResult,
  resolveMatchResult,
  cancelMatch,
  cancelMatchByAdmin,
  getMatches,
  getAllMatchesForAdmin,
  getTeamMatches,
  getMatchById,
};
