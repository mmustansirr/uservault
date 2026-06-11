// API client for UserVault.
//
// In dev the base URL is "/api" and Vite's proxy forwards it to the Express
// server (see vite.config.js). In production the same path is rewritten to the
// serverless handler (see vercel.json). The auth token is read from
// localStorage on every authenticated request; on any 401 from an authed call
// we clear the stored session and bounce to /login.

const BASE = '/api';
const TOKEN_KEY = 'uservault_token';
const USER_KEY = 'uservault_user';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY));
  } catch {
    return null;
  }
}

function setSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

async function request(path, { method = 'GET', body, auth = true } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'Network error — could not reach the server.');
  }

  // A 401 on an authenticated call means the session is gone: clear it and send
  // the user to the login screen. Login itself uses auth:false, so a failed
  // login (also 401) skips this and surfaces as an error the page can show.
  if (res.status === 401 && auth) {
    clearSession();
    if (window.location.pathname !== '/login') {
      window.location.assign('/login');
    }
    throw new ApiError(401, 'Session expired. Please sign in again.');
  }

  let data = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    const message = (data && data.error) || `Request failed (${res.status})`;
    throw new ApiError(res.status, message, data && data.details);
  }

  return data;
}

// ── Auth ──────────────────────────────────────────────────────────────────────

export async function login(email, password) {
  const data = await request('/auth/login', {
    method: 'POST',
    body: { email, password },
    auth: false,
  });
  setSession(data.token, data.user);
  return data.user;
}

export async function me() {
  const data = await request('/auth/me');
  return data.user;
}

export async function logout() {
  try {
    await request('/auth/logout', { method: 'POST' });
  } catch {
    // Best effort — clear the local session regardless of the server response.
  }
  clearSession();
}

// ── Users ─────────────────────────────────────────────────────────────────────

export async function listUsers(search = '') {
  const qs = search ? `?search=${encodeURIComponent(search)}` : '';
  const data = await request(`/users${qs}`);
  return data.users;
}

export async function createUser(body) {
  const data = await request('/users', { method: 'POST', body });
  return data.user;
}

export async function updateUser(id, body) {
  const data = await request(`/users/${id}`, { method: 'PUT', body });
  return data.user;
}

export async function deleteUser(id) {
  await request(`/users/${id}`, { method: 'DELETE' });
}
