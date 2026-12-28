import * as wishlistService from "../services/wishlistService.js";
import sendErrorResponse from "../utils/sendErrorResponse.js";

const getMyWishlist = async (req, res) => {
  try {
    const data = await wishlistService.getMyWishlist(req.accountId);
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return sendErrorResponse(res, error, "Wishlist error:");
  }
};

const addCourtToWishlist = async (req, res) => {
  try {
    const data = await wishlistService.addCourtToWishlist(
      req.accountId,
      req.params.courtId,
    );
    return res.status(201).json({
      success: true,
      message: "Court added to wishlist",
      ...data,
    });
  } catch (error) {
    return sendErrorResponse(res, error, "Wishlist error:");
  }
};

const removeCourtFromWishlist = async (req, res) => {
  try {
    const data = await wishlistService.removeCourtFromWishlist(
      req.accountId,
      req.params.courtId,
    );
    return res.status(200).json({
      success: true,
      message: "Court removed from wishlist",
      ...data,
    });
  } catch (error) {
    return sendErrorResponse(res, error, "Wishlist error:");
  }
};

export { getMyWishlist, addCourtToWishlist, removeCourtFromWishlist };
