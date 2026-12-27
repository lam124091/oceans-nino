import * as playerService from "../services/playerService.js";

const getMyProfile = async (req, res) => {
  try {
    const data = await playerService.getMyProfile(req.accountId);
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

const updateMyProfile = async (req, res) => {
  try {
    const data = await playerService.updateMyProfile(
      req.accountId,
      req.body || {},
    );
    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      ...data,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

const searchPlayers = async (req, res) => {
  try {
    const data = await playerService.searchPlayers(req.query);
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

const getPlayerById = async (req, res) => {
  try {
    const player = await playerService.getPlayerById(req.params.id);
    return res.status(200).json({ success: true, player });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

export { getMyProfile, updateMyProfile, searchPlayers, getPlayerById };
