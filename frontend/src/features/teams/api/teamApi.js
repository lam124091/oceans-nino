const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:3000/api"
).replace(/\/$/, "");

const toQueryString = (params = {}) => {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== "") {
      qs.set(key, String(val));
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : "";
};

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

export const teamApi = {
  // Player hiện tại (để nhận diện thành viên / Captain)
  getMyPlayerProfile: () => request("/players/me"),

  // --- TEAM ---
  getTeams: (params = {}) => request(`/teams${toQueryString(params)}`),
  getTeamById: (teamId) => request(`/teams/${teamId}`),
  getTeamMembers: (teamId) => request(`/teams/${teamId}/members`),
  createTeam: (payload) => request("/teams", { method: "POST", body: payload }),
  updateTeam: (teamId, payload) =>
    request(`/teams/${teamId}`, { method: "PATCH", body: payload }),
  removeMember: (teamId, playerId) =>
    request(`/teams/${teamId}/members/${playerId}`, { method: "DELETE" }),
  transferCaptain: (teamId, newCaptainPlayerId) =>
    request(`/teams/${teamId}/transfer-captain`, {
      method: "PATCH",
      body: { newCaptainPlayerId },
    }),
  leaveTeam: (teamId) => request(`/teams/${teamId}/leave`, { method: "POST" }),
  disbandTeam: (teamId) => request(`/teams/${teamId}`, { method: "DELETE" }),

  // --- TEAM REQUESTS / INVITATIONS ---
  createJoinRequest: (teamId, message = "") =>
    request(`/teams/${teamId}/requests`, {
      method: "POST",
      body: { message: message.trim() },
    }),
  getTeamRequests: (teamId, params = {}) =>
    request(`/teams/${teamId}/requests${toQueryString(params)}`),
  invitePlayer: (teamId, { playerId, message = "" }) =>
    request(`/teams/${teamId}/invitations`, {
      method: "POST",
      body: { playerId: playerId.trim(), message: message.trim() },
    }),
  getMyTeamRequests: (params = {}) =>
    request(`/team-requests/me${toQueryString(params)}`),
  respondToTeamRequest: (requestId, action) =>
    request(`/team-requests/${requestId}/respond`, {
      method: "PATCH",
      body: { action }, // ACCEPT | REJECT | CANCEL
    }),

  // --- PRACTICES (LỊCH TẬP) ---
  createPractice: (teamId, payload) =>
    request(`/teams/${teamId}/practices`, { method: "POST", body: payload }),
  getTeamPractices: (teamId, params = {}) =>
    request(`/teams/${teamId}/practices${toQueryString(params)}`),

  // --- MATCH REQUESTS (KÈO ĐẤU) ---
  createMatchRequest: (teamId, payload) =>
    request(`/teams/${teamId}/match-requests`, {
      method: "POST",
      body: payload,
    }),
  getTeamMatchRequests: (teamId, params = {}) =>
    request(`/teams/${teamId}/match-requests${toQueryString(params)}`),
  publishMatchRequest: (requestId) =>
    request(`/match-requests/${requestId}/publish`, { method: "PATCH" }),
  cancelMatchRequest: (requestId) =>
    request(`/match-requests/${requestId}/cancel`, { method: "PATCH" }),
  applyToMatchRequest: (requestId, message = "") =>
    request(`/match-requests/${requestId}/registrations`, {
      method: "POST",
      body: { message: message.trim() },
    }),
  confirmMatchRegistration: (requestId, registrationId) =>
    request(
      `/match-requests/${requestId}/registrations/${registrationId}/confirm`,
      { method: "POST" },
    ),
  // ⚠️ Kiểm tra lại prefix thực tế trong backend/app.js (matchRegistrationRoute.js)
  respondToMatchRegistration: (registrationId, action) =>
    request(`/match-registrations/${registrationId}/respond`, {
      method: "PATCH",
      body: { action }, // ACCEPT | DECLINE | CANCEL
    }),

  // --- MATCHES (LỊCH ĐẤU & LỊCH SỬ TRẬN) ---
  getTeamMatches: (teamId, params = {}) =>
    request(`/teams/${teamId}/matches${toQueryString(params)}`),

  // --- POSTS ---
  getTeamPosts: (teamId, params = {}) =>
    request(`/teams/${teamId}/posts${toQueryString(params)}`),
};
