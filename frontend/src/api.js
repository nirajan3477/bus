export const API = import.meta.env.VITE_API_URL || "https://busticketbookingbackend-tror.onrender.com";

function save(k, v) {
  localStorage.setItem(k, JSON.stringify(v));
}
function load(k) {
  try {
    return JSON.parse(localStorage.getItem(k) || "null");
  } catch {
    return null;
  }
}

export function getToken() {
  return load("token");
}
export function setToken(t) {
  save("token", t || null);
}
export function getUser() {
  return load("user");
}
export function setUser(u) {
  save("user", u || null);
}

async function jfetch(url, opts = {}) {
  const headers = { ...(opts.headers || {}) };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(url, { ...opts, headers });
  if (!res.ok) {
    let msg = await res.text();
    try {
      const j = JSON.parse(msg);
      msg = j.error || msg;
    } catch {}
    throw new Error(msg || res.statusText);
  }
  return res.json();
}

// helper: convert <input type="datetime-local"> to ISO UTC
export function localToISOZ(val) {
  return new Date(val).toISOString();
}

// import { getUser } from "./api";

export const api = {
  // auth
  register: ({ email, password, role, name }) =>
    jfetch(`${API}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, role, name }),
    }),
  login: ({ email, password }) =>
    jfetch(`${API}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    }),
  me: () => jfetch(`${API}/api/me`),

  // trips
  listTrips: () => jfetch(`${API}/api/trips`),
  getTrip: (tripId) => jfetch(`${API}/api/trips/${tripId}`),
  seatmap: (tripId, userId) =>
    jfetch(`${API}/api/trips/${tripId}/seatmap`, {
      headers: userId ? { "x-user-id": userId } : undefined,
    }),
  createTrip: (payload) =>
    jfetch(`${API}/api/trips`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  // holds
  hold: (tripId, seats, ttlMs = 120000) => {
    const u = getUser();
    return jfetch(`${API}/api/trips/${tripId}/hold`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(u?.id ? { "x-user-id": u.id } : {}),
      },
      body: JSON.stringify({ seats, ttlMs }),
    });
  },

  release: (tripId, seats) => {
    const u = getUser();
    return jfetch(`${API}/api/trips/${tripId}/hold`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        ...(u?.id ? { "x-user-id": u.id } : {}),
      },
      body: JSON.stringify({ seats }),
    });
  },

  checkout: (tripId, seats, buyer) => {
    const u = getUser();
    return jfetch(`${API}/api/trips/${tripId}/checkout`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(u?.id ? { "x-user-id": u.id } : {}),
      },
      body: JSON.stringify({ seats, ...buyer }),
    });
  },
};
