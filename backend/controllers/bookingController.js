import * as bookingService from "../services/bookingService.js";

const createBooking = async (req, res) => {
  try {
    const data = await bookingService.createBooking(
      req.accountId,
      req.body || {},
    );
    return res.status(201).json({
      success: true,
      message: "Booking request created successfully",
      ...data,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

const approveBooking = async (req, res) => {
  try {
    const data = await bookingService.approveBooking(
      req.accountId,
      req.params.id,
    );
    return res.status(200).json({
      success: true,
      message: "Booking approved and confirmed",
      ...data,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

const cancelMyBooking = async (req, res) => {
  try {
    const data = await bookingService.cancelBooking(
      req.accountId,
      req.params.id,
      {
        reason: req.body?.reason || "",
        isAdmin: false,
      },
    );
    return res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      ...data,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

const adminCancelBooking = async (req, res) => {
  try {
    const data = await bookingService.cancelBooking(
      req.accountId,
      req.params.id,
      {
        reason: req.body?.reason || "",
        isAdmin: true,
      },
    );
    return res.status(200).json({
      success: true,
      message: "Booking cancelled by admin (100% refunded if paid)",
      ...data,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

const getMyBookings = async (req, res) => {
  try {
    const data = await bookingService.getMyBookings(req.accountId, req.query);
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

const getBookingById = async (req, res) => {
  try {
    const data = await bookingService.getBookingById(
      req.accountId,
      req.params.id,
      { isAdmin: req.canManageBookings },
    );
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

const adminGetBookingById = async (req, res) => {
  try {
    const data = await bookingService.getBookingById(
      req.accountId,
      req.params.id,
      { isAdmin: true },
    );
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

const getAllBookingsForAdmin = async (req, res) => {
  try {
    const data = await bookingService.getAllBookingsForAdmin(req.query);
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

const getCourtBookedSlots = async (req, res) => {
  try {
    const data = await bookingService.getCourtBookedSlots(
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

export {
  createBooking,
  approveBooking,
  cancelMyBooking,
  adminCancelBooking,
  getMyBookings,
  getBookingById,
  adminGetBookingById,
  getAllBookingsForAdmin,
  getCourtBookedSlots,
};
