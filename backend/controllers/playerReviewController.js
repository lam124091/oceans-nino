import * as playerReviewService from "../services/playerReviewService.js";

const createPlayerReview = async (req, res) => {
  try {
    const data = await playerReviewService.createPlayerReview(
      req.accountId,
      req.body || {},
    );
    return res.status(201).json({
      success: true,
      message: "Player review submitted successfully",
      ...data,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

const getPlayerReviews = async (req, res) => {
  try {
    const data = await playerReviewService.getPlayerReviews(
      req.params.playerId,
      req.query,
    );
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

export { createPlayerReview, getPlayerReviews };
