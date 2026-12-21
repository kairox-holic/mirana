import type { PlayerState } from "./types";

const SESSION_KEY = "mirana.spotify.session";
const VERIFIER_KEY = "mirana.spotify.verifier";
const STATE_KEY = "mirana.spotify.state";

/* A Web API Client ID is 32 letters and numbers. Soloist API keys start with
   "spak_" and are rejected by the accounts server, so catch them early. */
const CLIENT_ID_PATTERN = /^[a-z0-9]{32}$/i;

export function validateClientId(raw: string): string | null {
  const value = raw.trim();
  if (!value) return "Add your Spotify Client ID first (Settings → Music).";
  if (/^spak_/i.test(value)) {
    return "That is a Spotify Soloist key (starts with spak_), not a Web API Client ID. Copy the Client ID from your app in the Spotify developer dashboard: 32 letters and numbers.";
  }
  if (!CLIENT_ID_PATTERN.test(value)) {
    return "That is not a Spotify Client ID. A Client ID has 32 letters and numbers. Copy it from your app in the Spotify developer dashboard.";
  }
  return null;
}

/** Drop any half-finished login so a failed attempt leaves nothing behind. */
export function clearAuthAttempt() {
  sessionStorage.removeItem(VERIFIER_KEY);
  localStorage.removeItem(VERIFIER_KEY);
  sessionStorage.removeItem(STATE_KEY);
  localStorage.removeItem(STATE_KEY);
}

export const DEFAULT_SCOPES =
  "user-read-playback-state user-modify-playback-state user-read-currently-playing user-read-email playlist-read-private";

export interface SpotifySession {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  scope: string;
}

/* The desktop build intercepts its OAuth redirect inside the app window, so no
   local server ever starts. Falling back to the page origin keeps the browser
   build working exactly as before. */
export function defaultRedirectUri(): string {
  return window.miranaDesktop?.redirectUri ?? `${window.location.origin}${window.location.pathname}`;
}

function base64Url(bytes: Uint8Array): string {
  let str = "";
  bytes.forEach((b) => (str += String.fromCharCode(b)));
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function randomString(length = 64): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return base64Url(bytes).slice(0, length);
}

async function challengeFor(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return base64Url(new Uint8Array(digest));
}

export function loadSession(): SpotifySession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as SpotifySession) : null;
  } catch {
    return null;
  }
}

export function saveSession(s: SpotifySession) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(s));
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

export async function beginLogin(clientId: string, redirectUri: string, scopes: string) {
  clearAuthAttempt();
  const verifier = randomString(96);
  /* Kept in both stores: the desktop shell navigates away to Spotify and back,
     which can drop sessionStorage depending on the platform. */
  sessionStorage.setItem(VERIFIER_KEY, verifier);
  localStorage.setItem(VERIFIER_KEY, verifier);
  const state = randomString(16);
  sessionStorage.setItem(STATE_KEY, state);
  localStorage.setItem(STATE_KEY, state);
  const params = new URLSearchParams({
    client_id: clientId.trim(),
    response_type: "code",
    redirect_uri: redirectUri,
    scope: scopes || DEFAULT_SCOPES,
    code_challenge_method: "S256",
    code_challenge: await challengeFor(verifier),
    state,
    show_dialog: "false",
  });
  window.location.href = `https://accounts.spotify.com/authorize?${params.toString()}`;
}

export function takeCallback(): { code: string; state: string | null } | null {
  const params = new URLSearchParams(window.location.search);
  const code = params.get("code");
  if (!code) return null;
  const state = params.get("state");
  window.history.replaceState({}, "", window.location.pathname);
  return { code, state };
}

export async function completeLogin(
  clientId: string,
  redirectUri: string,
  code: string,
  state?: string | null,
): Promise<SpotifySession> {
  const expected = sessionStorage.getItem(STATE_KEY) ?? localStorage.getItem(STATE_KEY);
  if (state && expected && state !== expected) {
    clearAuthAttempt();
    throw new Error("Spotify login could not be verified — please try again.");
  }
  const verifier = sessionStorage.getItem(VERIFIER_KEY) ?? localStorage.getItem(VERIFIER_KEY) ?? "";
  const body = new URLSearchParams({
    client_id: clientId.trim(),
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
    code_verifier: verifier,
  });
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    clearAuthAttempt();
    throw new Error(json.error_description || json.error || "Token exchange failed");
  }
  const session: SpotifySession = {
    accessToken: json.access_token,
    refreshToken: json.refresh_token,
    expiresAt: Date.now() + (json.expires_in ?? 3600) * 1000,
    scope: json.scope ?? "",
  };
  saveSession(session);
  clearAuthAttempt();
  return session;
}

export async function ensureSession(clientId: string): Promise<SpotifySession | null> {
  const session = loadSession();
  if (!session) return null;
  if (session.expiresAt - 60_000 > Date.now()) return session;
  if (!session.refreshToken) return null;
  const body = new URLSearchParams({
    client_id: clientId.trim(),
    grant_type: "refresh_token",
    refresh_token: session.refreshToken,
  });
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const json = await res.json();
  if (!res.ok) {
    clearSession();
    return null;
  }
  const next: SpotifySession = {
    accessToken: json.access_token,
    refreshToken: json.refresh_token ?? session.refreshToken,
    expiresAt: Date.now() + (json.expires_in ?? 3600) * 1000,
    scope: json.scope ?? session.scope,
  };
  saveSession(next);
  return next;
}

async function spotifyFetch(path: string, init: RequestInit, clientId: string) {
  const session = await ensureSession(clientId);
  if (!session) throw new Error("Not connected to Spotify");
  const res = await fetch(`https://api.spotify.com/v1${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${session.accessToken}`, ...(init.headers ?? {}) },
  });
  if (res.status === 204) return null;
  if (res.status === 401) {
    clearSession();
    throw new Error("Spotify session expired — reconnect");
  }
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Spotify ${res.status}: ${text.slice(0, 160)}`);
  }
  if (res.status === 202 || res.headers.get("content-length") === "0") return null;
  return res.json();
}

export async function fetchSpotifyPlayer(clientId: string): Promise<PlayerState | null> {
  const data = await spotifyFetch("/me/player", { method: "GET" }, clientId);
  if (!data) {
    return {
      connected: true,
      provider: "spotify",
      isPlaying: false,
      title: "Nothing playing",
      artist: "Open Spotify on a device",
      album: "",
      artwork: "",
      progressMs: 0,
      durationMs: 0,
    };
  }
  const item = data.item;
  return {
    connected: true,
    provider: "spotify",
    isPlaying: Boolean(data.is_playing),
    title: item?.name ?? "Unknown track",
    artist: (item?.artists ?? []).map((a: { name: string }) => a.name).join(", "),
    album: item?.album?.name ?? "",
    artwork: item?.album?.images?.[0]?.url ?? "",
    progressMs: data.progress_ms ?? 0,
    durationMs: item?.duration_ms ?? 0,
    device: data.device?.name,
  };
}

export async function controlSpotify(
  action: "playpause" | "next" | "previous" | "seek",
  clientId: string,
  positionMs?: number,
) {
  if (action === "seek") {
    await spotifyFetch(`/me/player/seek?position_ms=${positionMs ?? 0}`, { method: "PUT" }, clientId);
    return;
  }
  const map = {
    playpause: "/me/player/play",
    next: "/me/player/next",
    previous: "/me/player/previous",
  } as const;
  if (action === "playpause") {
    const state = await spotifyFetch("/me/player", { method: "GET" }, clientId);
    if (state?.is_playing) {
      await spotifyFetch("/me/player/pause", { method: "PUT" }, clientId);
    } else {
      await spotifyFetch("/me/player/play", { method: "PUT" }, clientId);
    }
    return;
  }
  await spotifyFetch(map[action], { method: "POST" }, clientId);
}
