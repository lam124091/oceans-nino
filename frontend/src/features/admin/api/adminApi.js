import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api";

const adminApiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

// ===== AUTH =====
const checkAuth = async () => {
  const { data } = await adminApiClient.get("/auth/check-auth");
  return data;
};

const logOut = async () => {
  const { data } = await adminApiClient.post("/auth/log-out");
  return data;
};

// ===== DASHBOARD =====
const getDashboardStats = async (params = {}) => {
  const { data } = await adminApiClient.get("/admin/dashboard", { params });
  return data;
};

// ===== PLAYERS & TEAMS =====
const getPlayers = async (params = {}) => {
  const { data } = await adminApiClient.get("/admin/players", { params });
  return data;
};

const getPlayerById = async (playerId) => {
  const { data } = await adminApiClient.get(`/admin/players/${playerId}`);
  return data;
};

const updatePlayerStatus = async (playerId, status) => {
  const { data } = await adminApiClient.patch(
    `/admin/players/${playerId}/status`,
    { status },
  );
  return data;
};

const getTeams = async (params = {}) => {
  const { data } = await adminApiClient.get("/admin/teams", { params });
  return data;
};

// ===== COURTS =====
const getCourts = async (params = {}) => {
  const { data } = await adminApiClient.get("/courts", { params });
  return data;
};

const createCourt = async (payload) => {
  const { data } = await adminApiClient.post("/courts", payload);
  return data;
};

const updateCourt = async (courtId, payload) => {
  const { data } = await adminApiClient.patch(`/courts/${courtId}`, payload);
  return data;
};

const deleteCourt = async (courtId) => {
  const { data } = await adminApiClient.delete(`/courts/${courtId}`);
  return data;
};

// ===== BOOKINGS =====
const getBookings = async (params = {}) => {
  const { data } = await adminApiClient.get("/bookings", { params });
  return data;
};

const getBookingById = async (bookingId) => {
  const { data } = await adminApiClient.get(`/bookings/${bookingId}`);
  return data;
};

const approveBooking = async (bookingId) => {
  const { data } = await adminApiClient.patch(`/bookings/${bookingId}/approve`);
  return data;
};

const adminCancelBooking = async (bookingId, reason = "") => {
  const { data } = await adminApiClient.patch(
    `/bookings/${bookingId}/admin-cancel`,
    { reason },
  );
  return data;
};

// ===== PAYMENTS =====
const markCodPaymentPaid = async (paymentId) => {
  const { data } = await adminApiClient.patch(
    `/payments/${paymentId}/mark-cod-paid`,
  );
  return data;
};

const getRevenueSummary = async ({ from = "", to = "" } = {}) => {
  const params = {};
  if (from) params.from = from;
  if (to) params.to = to;
  const { data } = await adminApiClient.get("/payments/revenue-summary", {
    params,
  });
  return data;
};

export {
  adminCancelBooking,
  approveBooking,
  checkAuth,
  createCourt,
  deleteCourt,
  getBookingById,
  getBookings,
  getCourts,
  getDashboardStats,
  getPlayerById,
  getPlayers,
  getRevenueSummary,
  getTeams,
  logOut,
  markCodPaymentPaid,
  updateCourt,
  updatePlayerStatus,
};
