/**
 * Centralized API Client for FindIt AI Server Endpoints.
 * Never trusts client-supplied roles or user IDs; relies on server session cookies/tokens.
 */

async function request(path, options = {}) {
  const { method = 'GET', body, token, headers = {} } = options;
  const finalHeaders = {
    ...(body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...headers,
  };

  const res = await fetch(path, {
    method,
    headers: finalHeaders,
    credentials: 'include',
    body: body ? JSON.stringify(body) : undefined,
  });

  let data;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const err = new Error(data?.error || `HTTP_${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const apiClient = {
  getSession: (token) => request('/api/auth', { token }),
  signup: (payload) => request('/api/auth', { method: 'POST', body: { action: 'signup', ...payload } }),
  verifyEmail: (payload) => request('/api/auth', { method: 'POST', body: { action: 'verify_email', ...payload } }),
  login: (payload) => request('/api/auth', { method: 'POST', body: { action: 'login', ...payload } }),
  logout: () => request('/api/auth', { method: 'POST', body: { action: 'logout' } }),
  requestReset: (email) => request('/api/auth', { method: 'POST', body: { action: 'request_reset', email } }),
  completeReset: (payload) => request('/api/auth', { method: 'POST', body: { action: 'complete_reset', ...payload } }),

  listReports: (params = {}, token) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/api/reports${qs ? `?${qs}` : ''}`, { token });
  },
  createReport: (payload, token) => request('/api/reports', { method: 'POST', body: payload, token }),

  listMatches: (includeResolved = false, token) =>
    request(`/api/matches?includeResolved=${includeResolved}`, { token }),

  listClaims: (token) => request('/api/claims', { token }),
  getClaimQuestions: (matchId, token) =>
    request('/api/claims', { method: 'POST', body: { action: 'questions', matchId }, token }),
  submitClaim: (payload, idempotencyKey, token) =>
    request('/api/claims', {
      method: 'POST',
      body: { action: 'submit', ...payload },
      headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {},
      token,
    }),
  confirmCustody: (payload, token) =>
    request('/api/claims', { method: 'POST', body: { action: 'custody', ...payload }, token }),
  reviewClaim: (payload, token) =>
    request('/api/claims', { method: 'POST', body: { action: 'review', ...payload }, token }),

  issueHandoverToken: (claimId, token) =>
    request('/api/handover', { method: 'POST', body: { action: 'issue', claimId }, token }),
  completeHandover: (payload, idempotencyKey, token) =>
    request('/api/handover', {
      method: 'POST',
      body: { action: 'complete', ...payload },
      headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {},
      token,
    }),

  listNotifications: (token) => request('/api/notifications', { token }),
  markNotificationRead: (notificationId, token) =>
    request('/api/notifications', { method: 'POST', body: { notificationId }, token }),
};
