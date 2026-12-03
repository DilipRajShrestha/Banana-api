async function request(path, options = {}) {
  const res = await fetch(path, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  getHealth: () => request('/api/health'),
  getMe: () => request('/api/auth/me'),
  register: (payload) => request('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  loginGoogle: (credential) => request('/api/auth/google', { method: 'POST', body: JSON.stringify({ credential }) }),
  loginGuest: (displayName) => request('/api/auth/guest', { method: 'POST', body: JSON.stringify({ displayName }) }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),

  getNextPuzzle: (mode, fallback = false) =>
    request(`/api/puzzles/next?mode=${encodeURIComponent(mode)}&fallback=${fallback}`),
  getHint: (token) =>
    request('/api/puzzles/hint', { method: 'POST', body: JSON.stringify({ token }) }),
  verifyPuzzle: (payload) => request('/api/puzzles/verify', { method: 'POST', body: JSON.stringify(payload) }),

  getLeaderboard: (mode = 'all') => request(`/api/leaderboard?mode=${encodeURIComponent(mode)}`),
  saveScore: (payload) => request('/api/scores', { method: 'POST', body: JSON.stringify(payload) }),
  sendTelemetry: (eventType, payload) =>
    request('/api/telemetry', { method: 'POST', body: JSON.stringify({ eventType, payload }) }).catch(() => {}),

  createRoom: (durationSec) => request('/api/rooms', { method: 'POST', body: JSON.stringify({ durationSec }) }),
  getRoom: (id) => request(`/api/rooms/${encodeURIComponent(id)}`),
  joinRoom: (id) => request(`/api/rooms/${encodeURIComponent(id)}/join`, { method: 'POST' }),
  startRoom: (id) => request(`/api/rooms/${encodeURIComponent(id)}/start`, { method: 'POST' }),
  submitDuelAnswer: (id, payload) =>
    request(`/api/rooms/${encodeURIComponent(id)}/answer`, { method: 'POST', body: JSON.stringify(payload) }),

  getAdminOverview: () => request('/api/admin/overview'),
  updateUserRole: (id, role) =>
    request(`/api/admin/users/${encodeURIComponent(id)}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }),
  deleteScore: (id) => request(`/api/admin/scores/${encodeURIComponent(id)}`, { method: 'DELETE' })
};
