import mongoose from "mongoose";

import {
  COURT_ENVIRONMENTS,
  COURT_REGIONS,
  COURT_STATUSES,
  MATCH_FORMATS,
} from "../constants/enums.js";
import addressSchema from "./schemas/address.schema.js";
import courtRatingStatsSchema from "./schemas/court-rating-stats.schema.js";

const courtImageSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: true,
      trim: true,
    },
    publicId: {
      type: String,
      default: null,
    },
  },
  { _id: false },
);

const operatingHoursSchema = new mongoose.Schema(
  {
    openTime: {
      type: String,
      required: true,
      match: /^([01]\d|2[0-3]):([0-5]\d)$/, // Định dạng "HH:mm", vd "06:00"
    },
    closeTime: {
      type: String,
      required: true,
      match: /^([01]\d|2[0-3]):([0-5]\d)$/, // vd "22:00" hoặc "23:59"
    },
  },
  { _id: false },
);

const courtSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },
    address: {
      type: addressSchema,
      required: true,
    },
    region: {
      type: String,
      enum: COURT_REGIONS,
      required: true,
    },

    images: {
      type: [courtImageSchema],
      default: [],
    },
    environment: {
      type: String,
      enum: COURT_ENVIRONMENTS,
      required: true,
    },
    courtType: {
      type: String,
      enum: MATCH_FORMATS,
      required: true,
    },
    pricePerHour: {
      type: Number,
      required: true,
      min: 0,
    },
    operatingHours: {
      type: operatingHoursSchema,
      required: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
    ratingStats: {
      type: courtRatingStatsSchema,
      default: () => ({}),
    },
    status: {
      type: String,
      enum: COURT_STATUSES,
      default: "AVAILABLE",
    },
  },
  {
    timestamps: true,
  },
);

courtSchema.index({ status: 1, "address.city": 1, courtType: 1 });
courtSchema.index({ status: 1, pricePerHour: 1 });
courtSchema.index({ "ratingStats.avgOverall": -1 });

const Court = mongoose.model("Court", courtSchema);
export default Court;
