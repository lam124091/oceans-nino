import * as notificationService from "../services/notificationService.js";
import sendErrorResponse from "../utils/sendErrorResponse.js";

const getMyNotifications = async (req, res) => {
  try {
    const data = await notificationService.getMyNotifications(
      req.accountId,
      req.query,
    );
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return sendErrorResponse(res, error, "Notification error:");
  }
};

const getUnreadCount = async (req, res) => {
  try {
    const data = await notificationService.getUnreadCount(req.accountId);
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return sendErrorResponse(res, error, "Notification error:");
  }
};

const markAsRead = async (req, res) => {
  try {
    const data = await notificationService.markAsRead(
      req.accountId,
      req.params.id,
    );
    return res.status(200).json({
      success: true,
      message: "Notification marked as read",
      ...data,
    });
  } catch (error) {
    return sendErrorResponse(res, error, "Notification error:");
  }
};

const markAllAsRead = async (req, res) => {
  try {
    const data = await notificationService.markAllAsRead(req.accountId);
    return res.status(200).json({
      success: true,
      message: "All notifications marked as read",
      ...data,
    });
  } catch (error) {
    return sendErrorResponse(res, error, "Notification error:");
  }
};

export { getMyNotifications, getUnreadCount, markAsRead, markAllAsRead };
