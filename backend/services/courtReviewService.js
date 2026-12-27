const round1 = (val) => Math.round(val * 10) / 10;

// Gọi lại hàm này sau khi tạo mới, sửa điểm, hoặc Admin soft-delete 1 review
const recalculateCourtRatingStats = async (courtId) => {
  const [stats] = await CourtReview.aggregate([
    {
      $match: {
        courtId: new mongoose.Types.ObjectId(String(courtId)),
        status: "ACTIVE",
      },
    },
    {
      $group: {
        _id: "$courtId",
        avgOverall: { $avg: "$overall" },
        avgFacility: { $avg: "$facility" },
        avgCleanliness: { $avg: "$cleanliness" },
        avgService: { $avg: "$service" },
        totalReviews: { $sum: 1 },
      },
    },
  ]);

  const ratingStats = stats
    ? {
        avgOverall: round1(stats.avgOverall),
        avgFacility: round1(stats.avgFacility),
        avgCleanliness: round1(stats.avgCleanliness),
        avgService: round1(stats.avgService),
        totalReviews: stats.totalReviews,
      }
    : {
        avgOverall: 0,
        avgFacility: 0,
        avgCleanliness: 0,
        avgService: 0,
        totalReviews: 0,
      };

  await Court.findByIdAndUpdate(courtId, { ratingStats });
  return ratingStats;
};

const createCourtReview = async ({
  playerId,
  bookingId,
  facility,
  cleanliness,
  service,
  comment = "",
  media = [],
}) => {
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    const err = new Error("Booking not found");
    err.statusCode = 404;
    throw err;
  }

  // Chỉ đúng người đặt đơn đó mới được đánh giá
  if (String(booking.bookedBy) !== String(playerId)) {
    const err = new Error("You can only review your own booking");
    err.statusCode = 403;
    throw err;
  }

  // Chỉ đơn đã xác nhận và đã kết thúc giờ chơi mới được review
  if (booking.status !== "CONFIRMED") {
    const err = new Error("Only confirmed bookings can be reviewed");
    err.statusCode = 400;
    throw err;
  }
  if (booking.endTime > new Date()) {
    const err = new Error("You can review only after the booking has ended");
    err.statusCode = 400;
    throw err;
  }

  if (media.length > 5) {
    const err = new Error("Maximum 5 images/videos per review");
    err.statusCode = 400;
    throw err;
  }

  try {
    // Lấy courtId thẳng từ booking (không tin courtId do client gửi lên)
    const review = await CourtReview.create({
      courtId: booking.courtId,
      playerId,
      bookingId: booking._id,
      facility,
      cleanliness,
      service,
      comment,
      media,
    });

    await recalculateCourtRatingStats(booking.courtId);
    return review;
  } catch (error) {
    if (error.code === 11000) {
      const err = new Error("This booking has already been reviewed");
      err.statusCode = 409;
      throw err;
    }
    throw error;
  }
};
