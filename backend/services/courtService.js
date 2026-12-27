import mongoose from "mongoose";

import Court from "../models/court.model.js";
import createServiceError from "../utils/createServiceError.js";

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getCourts = async (query = {}) => {
  const {
    region,
    province,
    city,
    courtType,
    environment,
    status,
    search,
    page = 1,
    limit = 12,
  } = query;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const filter = {};

  // Mặc định chỉ lấy sân đang hoạt động (Admin muốn xem cả INACTIVE thì truyền ?status=INACTIVE)
  if (status) {
    filter.status = status.trim().toUpperCase();
  } else {
    filter.status = { $ne: "INACTIVE" };
  }

  if (region) {
    filter.region = region.trim().toUpperCase();
  }
  if (province) {
    filter["address.province"] = new RegExp(escapeRegex(province.trim()), "i");
  }
  if (city) {
    filter["address.city"] = new RegExp(escapeRegex(city.trim()), "i");
  }
  if (courtType) {
    filter.courtType = courtType.trim();
  }
  if (environment) {
    filter.environment = environment.trim().toUpperCase();
  }
  if (search) {
    filter.name = new RegExp(escapeRegex(search.trim()), "i");
  }

  const [items, total] = await Promise.all([
    Court.find(filter)
      .sort({ "ratingStats.avgOverall": -1, createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    Court.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  };
};

const getCourtById = async (courtId) => {
  if (!mongoose.Types.ObjectId.isValid(courtId)) {
    throw createServiceError("Invalid court id", 400);
  }

  const court = await Court.findById(courtId);
  if (!court || court.status === "INACTIVE") {
    throw createServiceError("Court not found", 404);
  }

  return court;
};

const createCourt = async (payload = {}) => {
  const {
    name,
    region,
    address,
    images,
    environment,
    courtType,
    pricePerHour,
    operatingHours,
    description,
    status,
  } = payload;

  if (
    !name ||
    !region ||
    !address ||
    !environment ||
    !courtType ||
    pricePerHour === undefined
  ) {
    throw createServiceError("Missing required court fields", 400);
  }

  try {
    const court = await Court.create({
      name,
      region: region.trim().toUpperCase(),
      address,
      images,
      environment: environment.trim().toUpperCase(),
      courtType: courtType.trim(),
      pricePerHour,
      operatingHours,
      description,
      status,
    });
    return court;
  } catch (error) {
    if (error.name === "ValidationError") {
      throw createServiceError(error.message, 400);
    }
    throw error;
  }
};

const updateCourt = async (courtId, payload = {}) => {
  if (!mongoose.Types.ObjectId.isValid(courtId)) {
    throw createServiceError("Invalid court id", 400);
  }

  const court = await Court.findById(courtId);
  if (!court) {
    throw createServiceError("Court not found", 404);
  }

  const allowedFields = [
    "name",
    "region",
    "address",
    "images",
    "environment",
    "courtType",
    "pricePerHour",
    "operatingHours",
    "description",
    "status",
  ];

  for (const field of allowedFields) {
    if (payload[field] !== undefined) {
      court[field] = payload[field];
    }
  }

  try {
    await court.save();
    return court;
  } catch (error) {
    if (error.name === "ValidationError") {
      throw createServiceError(error.message, 400);
    }
    throw error;
  }
};

const deleteCourt = async (courtId) => {
  if (!mongoose.Types.ObjectId.isValid(courtId)) {
    throw createServiceError("Invalid court id", 400);
  }

  const court = await Court.findById(courtId);
  if (!court) {
    throw createServiceError("Court not found", 404);
  }

  // Soft delete để giữ lịch sử Booking / Match cũ
  court.status = "INACTIVE";
  await court.save();

  return court;
};

export { getCourts, getCourtById, createCourt, updateCourt, deleteCourt };
