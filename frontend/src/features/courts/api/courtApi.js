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
    const err = new Error(data?.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.code = data?.code;
    err.data = data;
    throw err;
  }

  return data;
}

export const courtApi = {
  // Public: danh sách / lọc sân (dùng cho sân tương tự)
  getCourts: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== "") {
        qs.set(key, String(val));
      }
    });
    const queryStr = qs.toString();
    return request(`/courts${queryStr ? `?${queryStr}` : ""}`);
  },

  // Public: chi tiết 1 sân
  getCourtById: (courtId) => request(`/courts/${courtId}`),

  // Public: khung giờ đã bị giữ chỗ trong ngày YYYY-MM-DD (đã mount ở bookingRoute.js)
  getBookedSlots: (courtId, date) =>
    request(
      `/bookings/courts/${courtId}/booked-slots?date=${encodeURIComponent(date)}`,
    ),

  // Public: danh sách đánh giá của sân (đối chiếu mount path trong app.js)
  getCourtReviews: (courtId, { page = 1, limit = 10 } = {}) =>
    request(`/court-reviews/courts/${courtId}?page=${page}&limit=${limit}`),

  // Auth: Wishlist sân (đối chiếu path thật trong wishlist-routes.js & app.js)
  getMyWishlist: () => request("/wishlists"),
  addCourtToWishlist: (courtId) =>
    request(`/wishlists/courts/${courtId}`, { method: "POST" }),
  removeCourtFromWishlist: (courtId) =>
    request(`/wishlists/courts/${courtId}`, { method: "DELETE" }),
};
