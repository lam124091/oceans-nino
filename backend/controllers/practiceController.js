import * as practiceService from "../services/practiceService.js";
import sendErrorResponse from "../utils/sendErrorResponse.js";

const createPractice = async (req, res) => {
  try {
    const practice = await practiceService.createPractice(
      req.playerId,
      req.params.teamId,
      req.body || {},
    );
    return res.status(201).json({
      success: true,
      message: "Practice created successfully",
      practice,
    });
  } catch (error) {
    return sendErrorResponse(res, error, "Practice error:");
  }
};

const getPublicPractices = async (req, res) => {
  try {
    const data = await practiceService.getPublicPractices(req.query);
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return sendErrorResponse(res, error, "Practice error:");
  }
};

const getTeamPractices = async (req, res) => {
  try {
    const data = await practiceService.getTeamPractices(
      req.params.teamId,
      req.query,
    );
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return sendErrorResponse(res, error, "Practice error:");
  }
};

const getPracticeById = async (req, res) => {
  try {
    const data = await practiceService.getPracticeById(req.params.id);
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return sendErrorResponse(res, error, "Practice error:");
  }
};

const updatePractice = async (req, res) => {
  try {
    const practice = await practiceService.updatePractice(
      req.accountId,
      req.params.id,
      req.body || {},
    );
    return res.status(200).json({
      success: true,
      message: "Practice updated successfully",
      practice,
    });
  } catch (error) {
    return sendErrorResponse(res, error, "Practice error:");
  }
};

const joinPractice = async (req, res) => {
  try {
    const data = await practiceService.joinPractice(
      req.accountId,
      req.params.id,
    );
    return res.status(200).json({
      success: true,
      message: "Joined practice successfully",
      ...data,
    });
  } catch (error) {
    return sendErrorResponse(res, error, "Practice error:");
  }
};

const leavePractice = async (req, res) => {
  try {
    const data = await practiceService.leavePractice(
      req.accountId,
      req.params.id,
    );
    return res.status(200).json({
      success: true,
      message: "Left practice successfully",
      ...data,
    });
  } catch (error) {
    return sendErrorResponse(res, error, "Practice error:");
  }
};

export {
  createPractice,
  getPublicPractices,
  getTeamPractices,
  getPracticeById,
  updatePractice,
  joinPractice,
  leavePractice,
};
