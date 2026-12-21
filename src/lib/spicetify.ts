import type { PlayerState } from "./types";

/**
 * Spicetify bridge.
 *
 * Spotify's desktop client can't be polled from a browser, so Spicetify users run a
 * local bridge. We accept either an HTTP JSON endpoint (spotify-playback-api style)
 * or a WebSocket bridge (spicetify-websocket / spicetify-connect-api), and normalise
 * whichever snapshot shape it returns.
 */

type Json = Record<string, unknown>;

let socket: WebSocket | null = null;
let socketUrl = "";
let socketToken = "";
let latest: PlayerState | null = null;
let socketError = "";

function num(...values: unknown[]): number {
  for (const v of values) if (typeof v === "number" && Number.isFinite(v)) return v;
  return 0;
}

function str(...values: unknown[]): string {
  for (const v of values) if (typeof v === "string" && v.length) return v;
  return "";
}

function pickArt(obj: Json | undefined): string {
  if (!obj) return "";
  const album = obj.album as Json | undefined;
  const images = (album?.images ?? obj.images) as Array<{ url?: string }> | undefined;
  return str(
    images?.[0]?.url,
    obj.image,
    obj.albumArt,
    obj.albumArtUrl,
    obj.cover,
    obj.artwork,
    obj.thumbnail,
  );
}

export function normalizeBridgeSnapshot(raw: unknown): PlayerState | null {
  if (!raw || typeof raw !== "object") return null;
  const root = raw as Json;
  const inner = (root.state ?? root.player ?? root.data ?? root) as Json;
  const track = (inner.item ?? inner.track ?? inner.song ?? inner.current ?? {}) as Json;
  const album = (track.album ?? {}) as Json;
  const artists = track.artists as Array<{ name?: string }> | undefined;
  const title = str(track.name, track.title, track.song, inner.title, inner.name);
  if (!title) return null;
  const playing =
    typeof inner.isPlaying === "boolean"
      ? inner.isPlaying
      : typeof inner.is_playing === "boolean"
        ? inner.is_playing
        : Boolean(inner.playing);
  const progress = num(inner.progress, inner.progress_ms, inner.progressMs);
  const duration = num(track.duration_ms, track.duration, inner.duration, inner.duration_ms);
  return {
    connected: true,
    provider: "spicetify",
    isPlaying: playing,
    title,
    artist: artists?.length
      ? artists.map((a) => a.name ?? "").filter(Boolean).join(", ")
      : str(track.artist, track.artistName, inner.artist, inner.artistName, "Spicetify"),
    album: str(album.name, track.album_name),
    artwork: pickArt(track) || pickArt(root),
    progressMs: progress,
    durationMs: duration,
    device: str(inner.device, inner.device_name, "Spotify desktop"),
  };
}

function httpBase(url: string): string {
  return url.trim().replace(/\/+$/, "");
}

async function tryHttp(url: string, token: string): Promise<PlayerState | null> {
  const base = httpBase(url);
  const candidates = base.endsWith("/state") || base.endsWith("/player") ? [base] : [`${base}/state`, `${base}/player`, `${base}/now-playing`, base];
  let lastError = "";
  for (const candidate of candidates) {
    try {
      const res = await fetch(candidate, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        signal: AbortSignal.timeout(3500),
      });
      if (!res.ok) {
        lastError = `HTTP ${res.status}`;
        continue;
      }
      const json = await res.json();
      const state = normalizeBridgeSnapshot(json);
      if (state) return state;
      lastError = "Unrecognised snapshot shape";
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    }
  }
  throw new Error(
    lastError
      ? `Bridge unreachable (${lastError}). Is the Spicetify bridge running?`
      : "Bridge unreachable",
  );
}

function openSocket(url: string, token: string) {
  if (socket && socketUrl === url && socket.readyState <= 1) return socket;
  socket?.close();
  socketUrl = url;
  socketToken = token;
  socketError = "";
  latest = null;
  try {
    socket = new WebSocket(url);
  } catch (err) {
    socketError = err instanceof Error ? err.message : "WebSocket failed";
    return null;
  }
  socket.onopen = () => {
    const hello = token ? { type: "auth", token } : { type: "getState" };
    socket?.send(JSON.stringify(hello));
    socket?.send(JSON.stringify({ type: "get_state" }));
    socket?.send(JSON.stringify({ type: "get_player_state" }));
  };
  socket.onmessage = (event) => {
    try {
      const parsed = JSON.parse(typeof event.data === "string" ? event.data : "");
      const state = normalizeBridgeSnapshot(parsed);
      if (state) latest = state;
    } catch {
      /* ignore non-JSON keepalives */
    }
  };
  socket.onerror = () => {
    socketError = "WebSocket error";
  };
  socket.onclose = () => {
    socket = null;
  };
  return socket;
}

async function waitForSocket(ms = 1800): Promise<PlayerState | null> {
  const started = Date.now();
  while (Date.now() - started < ms) {
    if (latest) return latest;
    await new Promise((r) => setTimeout(r, 120));
  }
  return latest;
}

export async function readSpicetify(url: string, token = ""): Promise<PlayerState> {
  if (!url.trim()) throw new Error("Add your Spicetify bridge URL in Settings → Music");
  if (url.startsWith("ws://") || url.startsWith("wss://")) {
    openSocket(url, token);
    if (socketError) throw new Error(`WebSocket bridge failed: ${socketError}`);
    const state = await waitForSocket();
    if (!state) {
      if (socketError) throw new Error(`WebSocket bridge failed: ${socketError}`);
      throw new Error(
        `No player state arrived from ${url}. Is the bridge running, and does it answer getState?`,
      );
    }
    return { ...state, connected: true };
  }
  const state = await tryHttp(url, token);
  if (!state) throw new Error("Bridge returned no player state");
  return state;
}

export async function controlSpicetify(
  action: "playpause" | "next" | "previous",
  url: string,
  token: string,
) {
  if (url.startsWith("ws://") || url.startsWith("wss://")) {
    openSocket(url, token);
    const payload = action === "playpause" ? "playPause" : action === "next" ? "next" : "previous";
    const send = () => {
      socket?.send(JSON.stringify({ type: payload }));
      socket?.send(JSON.stringify({ command: payload }));
    };
    if (socket?.readyState === WebSocket.OPEN) send();
    else socket?.addEventListener("open", send, { once: true });
    return;
  }
  const base = httpBase(url);
  const path = action === "playpause" ? "playPause" : action;
  const res = await fetch(`${base}/${path}`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    signal: AbortSignal.timeout(3000),
  });
  if (!res.ok) throw new Error(`Bridge control failed (HTTP ${res.status})`);
}

export function bridgeStatus() {
  return { connected: Boolean(socket && socket.readyState === WebSocket.OPEN), error: socketError };
}
