import * as promotionService from "../services/promotionService.js";

const getAvailablePromotions = async (req, res) => {
  try {
    const data = await promotionService.getAvailablePromotions(req.query);
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

const validatePromotion = async (req, res) => {
  try {
    const data = await promotionService.validatePromotion(
      req.accountId,
      req.body || {},
    );
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

const getPromotions = async (req, res) => {
  try {
    const data = await promotionService.getPromotions(req.query);
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

const getPromotionById = async (req, res) => {
  try {
    const promotion = await promotionService.getPromotionById(req.params.id);
    return res.status(200).json({ success: true, promotion });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

const createPromotion = async (req, res) => {
  try {
    const promotion = await promotionService.createPromotion(
      req.accountId,
      req.body || {},
    );
    return res.status(201).json({
      success: true,
      message: "Promotion created successfully",
      promotion,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

const updatePromotion = async (req, res) => {
  try {
    const promotion = await promotionService.updatePromotion(
      req.params.id,
      req.body || {},
    );
    return res.status(200).json({
      success: true,
      message: "Promotion updated successfully",
      promotion,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

const deactivatePromotion = async (req, res) => {
  try {
    const promotion = await promotionService.deactivatePromotion(req.params.id);
    return res.status(200).json({
      success: true,
      message: "Promotion deactivated successfully",
      promotion,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

export {
  getAvailablePromotions,
  validatePromotion,
  getPromotions,
  getPromotionById,
  createPromotion,
  updatePromotion,
  deactivatePromotion,
};
