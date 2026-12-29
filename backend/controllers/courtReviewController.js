import * as courtReviewService from "../services/courtReviewService.js";

const createCourtReview = async (req, res) => {
  try {
    const data = await courtReviewService.createCourtReview(
      req.accountId,
      req.body || {},
    );
    return res.status(201).json({
      success: true,
      message: "Review submitted successfully",
      ...data,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

const getCourtReviews = async (req, res) => {
  try {
    const data = await courtReviewService.getCourtReviews(
      req.params.courtId,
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

export { createCourtReview, getCourtReviews };
