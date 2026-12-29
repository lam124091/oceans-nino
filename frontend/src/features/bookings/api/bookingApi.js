const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:3000/api"
).replace(/\/$/, "");

async function request(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (options.body !== undefined && !(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: "include",
    body:
      options.body !== undefined && !(options.body instanceof FormData)
        ? JSON.stringify(options.body)
        : options.body,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok || data?.success === false) {
    const err = new Error(data?.message || `Yêu cầu thất bại (${res.status})`);
    err.status = res.status;
    err.code = data?.code;
    err.data = data;
    throw err;
  }

  return data;
}

export const bookingApi = {
  createBooking: (payload) =>
    request("/bookings", {
      method: "POST",
      body: payload,
    }),

  getMyBookings: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== "") {
        qs.set(key, String(val));
      }
    });
    const queryStr = qs.toString();
    return request(`/bookings/me${queryStr ? `?${queryStr}` : ""}`);
  },

  getBookingById: (bookingId) => request(`/bookings/${bookingId}`),

  cancelMyBooking: (bookingId, reason = "") =>
    request(`/bookings/${bookingId}/cancel`, {
      method: "PATCH",
      body: { reason: reason.trim().slice(0, 300) },
    }),

  payRemainingBalance: (bookingId, method = "VNPAY") =>
    request(`/payments/${bookingId}/pay-remaining`, {
      method: "POST",
      body: { method },
    }),

  createCourtReview: (payload) =>
    request("/court-reviews", {
      method: "POST",
      body: payload,
    }),

  validatePromotion: ({ code, orderValue }) =>
    request("/promotions/validate", {
      method: "POST",
      body: { code, orderValue, subTotal: orderValue },
    }),

  getMyPlayerProfile: () => request("/players/me"),
};
