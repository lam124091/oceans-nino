import express from "express";

import * as bookingController from "../controllers/bookingController.js";
import requirePermission, {
  optionalRequirePermission,
} from "../middlewares/requirePermission.js";
import verifyToken from "../middlewares/verifyToken.js";

const router = express.Router();

// PUBLIC: xem khung giờ đã giữ chỗ của 1 sân theo ngày (?date=YYYY-MM-DD)
router.get(
  "/courts/:courtId/booked-slots",
  bookingController.getCourtBookedSlots,
);

// GET MY BOOKINGS (Player)
router.get("/me", verifyToken, bookingController.getMyBookings);

// GET ALL BOOKINGS (Admin - lọc ?status=&courtId=&bookedBy=<playerId>&from=&to=)
router.get(
  "/",
  verifyToken,
  requirePermission("booking:manage"),
  bookingController.getAllBookingsForAdmin,
);

// GET BOOKING DETAIL (Admin)
router.get(
  "/admin/:id",
  verifyToken,
  requirePermission("booking:manage"),
  bookingController.adminGetBookingById,
);

// GET BOOKING DETAIL (Player chủ đơn)
router.get(
  "/:id",
  verifyToken,
  optionalRequirePermission("booking:manage", "canManageBookings"),
  bookingController.getBookingById,
);

// CREATE BOOKING (Player)
router.post(
  "/",
  verifyToken,
  requirePermission("booking:create"),
  bookingController.createBooking,
);

// APPROVE BOOKING (Admin)
router.patch(
  "/:id/approve",
  verifyToken,
  requirePermission("booking:manage"),
  bookingController.approveBooking,
);

// CANCEL MY BOOKING (Player)
router.patch("/:id/cancel", verifyToken, bookingController.cancelMyBooking);

// ADMIN CANCEL BOOKING (Admin)
router.patch(
  "/:id/admin-cancel",
  verifyToken,
  requirePermission("booking:manage"),
  bookingController.adminCancelBooking,
);

export default router;
