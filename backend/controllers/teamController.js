import * as teamService from "../services/teamService.js";
import sendErrorResponse from "../utils/sendErrorResponse.js";

const createTeam = async (req, res) => {
  try {
    const data = await teamService.createTeam(req.accountId, req.body || {});
    return res.status(201).json({
      success: true,
      message: "Team created successfully",
      ...data,
    });
  } catch (error) {
    return sendErrorResponse(res, error, "Team error:");
  }
};

const getTeams = async (req, res) => {
  try {
    const data = await teamService.getTeams(req.query);
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return sendErrorResponse(res, error, "Team error:");
  }
};

const getTeamById = async (req, res) => {
  try {
    const team = await teamService.getTeamById(req.params.teamId);
    return res.status(200).json({ success: true, team });
  } catch (error) {
    return sendErrorResponse(res, error, "Team error:");
  }
};

const updateTeam = async (req, res) => {
  try {
    const team = await teamService.updateTeam(
      req.params.teamId,
      req.body || {},
    );
    return res.status(200).json({
      success: true,
      message: "Team updated successfully",
      team,
    });
  } catch (error) {
    return sendErrorResponse(res, error, "Team error:");
  }
};

const getTeamMembers = async (req, res) => {
  try {
    const members = await teamService.getTeamMembers(req.params.teamId);
    return res.status(200).json({ success: true, members });
  } catch (error) {
    return sendErrorResponse(res, error, "Team error:");
  }
};

const removeMember = async (req, res) => {
  try {
    const data = await teamService.removeMember(
      req.params.teamId,
      req.params.playerId,
      req.playerId,
    );
    return res.status(200).json({
      success: true,
      message: "Member removed from team",
      ...data,
    });
  } catch (error) {
    return sendErrorResponse(res, error, "Team error:");
  }
};

const transferCaptain = async (req, res) => {
  try {
    const data = await teamService.transferCaptain(
      req.params.teamId,
      req.playerId,
      req.body?.newCaptainPlayerId,
    );
    return res.status(200).json({
      success: true,
      message: "Captaincy transferred successfully",
      ...data,
    });
  } catch (error) {
    return sendErrorResponse(res, error, "Team error:");
  }
};

const leaveTeam = async (req, res) => {
  try {
    const data = await teamService.leaveTeam(
      req.params.teamId,
      req.playerId,
      req.teamRole,
    );
    return res.status(200).json({
      success: true,
      message: data.disbanded
        ? "Team disbanded because you were the last member"
        : "You have left the team",
      ...data,
    });
  } catch (error) {
    return sendErrorResponse(res, error, "Team error:");
  }
};

const disbandTeam = async (req, res) => {
  try {
    const data = await teamService.disbandTeam(req.params.teamId);
    return res.status(200).json({
      success: true,
      message: "Team disbanded successfully",
      ...data,
    });
  } catch (error) {
    return sendErrorResponse(res, error, "Team error:");
  }
};

export {
  createTeam,
  getTeams,
  getTeamById,
  updateTeam,
  getTeamMembers,
  removeMember,
  transferCaptain,
  leaveTeam,
  disbandTeam,
};
