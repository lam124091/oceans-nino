import * as courtService from "../services/courtService.js";

const getCourts = async (req, res) => {
  try {
    const data = await courtService.getCourts(req.query);
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

const getCourtById = async (req, res) => {
  try {
    const court = await courtService.getCourtById(req.params.id);
    return res.status(200).json({ success: true, court });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

const createCourt = async (req, res) => {
  try {
    const court = await courtService.createCourt(req.body || {});
    return res.status(201).json({
      success: true,
      message: "Court created successfully",
      court,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

const updateCourt = async (req, res) => {
  try {
    const court = await courtService.updateCourt(req.params.id, req.body || {});
    return res.status(200).json({
      success: true,
      message: "Court updated successfully",
      court,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

const deleteCourt = async (req, res) => {
  try {
    const court = await courtService.deleteCourt(req.params.id);
    return res.status(200).json({
      success: true,
      message: "Court deactivated successfully",
      court,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

export { getCourts, getCourtById, createCourt, updateCourt, deleteCourt };
