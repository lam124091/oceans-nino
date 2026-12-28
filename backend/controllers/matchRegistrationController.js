import * as matchRegistrationService from "../services/matchRegistrationService.js";
import sendErrorResponse from "../utils/sendErrorResponse.js";

const inviteTeam = async (req, res) => {
  try {
    const data = await matchRegistrationService.inviteTeam(
      req.accountId,
      req.params.id,
      req.body || {},
    );
    return res.status(201).json({
      success: true,
      message: "Team invited successfully",
      ...data,
    });
  } catch (error) {
    return sendErrorResponse(res, error, "MatchRegistration error:");
  }
};

const applyToMatchRequest = async (req, res) => {
  try {
    const data = await matchRegistrationService.applyToMatchRequest(
      req.accountId,
      req.params.id,
      req.body || {},
    );
    return res.status(201).json({
      success: true,
      message: "Applied to match request successfully",
      ...data,
    });
  } catch (error) {
    return sendErrorResponse(res, error, "MatchRegistration error:");
  }
};

const respondToRegistration = async (req, res) => {
  try {
    const data = await matchRegistrationService.respondToRegistration(
      req.accountId,
      req.params.id,
      req.body || {},
    );
    return res.status(200).json({
      success: true,
      message: `Registration processed: ${data.outcome}`,
      ...data,
    });
  } catch (error) {
    return sendErrorResponse(res, error, "MatchRegistration error:");
  }
};

const confirmMatchRegistration = async (req, res) => {
  try {
    const data = await matchRegistrationService.confirmMatchRegistration(
      req.accountId,
      req.params.id,
      req.params.registrationId,
    );
    return res.status(200).json({
      success: true,
      message: "Match confirmed successfully",
      ...data,
    });
  } catch (error) {
    return sendErrorResponse(res, error, "MatchRegistration error:");
  }
};

export {
  inviteTeam,
  applyToMatchRequest,
  respondToRegistration,
  confirmMatchRegistration,
};
