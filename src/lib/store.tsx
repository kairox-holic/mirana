import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type {
  Appearance,
  MusicSettings,
  OppStatus,
  Opportunity,
  Settings,
  StudyDay,
  StudySettings,
} from "./types";
import { DEFAULT_SETTINGS } from "./data";
import { applyAppearance } from "./theme";
import { normalizeBridgeSnapshot } from "./spicetify";
import {
  DEFAULT_SCOPES,
  beginLogin,
  completeLogin,
  ensureSession,
  fetchSpotifyPlayer,
  controlSpotify,
  takeCallback,
  validateClientId,
  clearAuthAttempt,
} from "./spotify";
import { readSpicetify, controlSpicetify } from "./spicetify";
import { uid } from "./utils";
import { dayKey, phaseSeconds } from "./study";

const STORAGE_KEY = "mirana.v2";
const PLAYER_POLL_KEY = "mirana.player.poll";

interface Persisted {
  settings: Settings;
  statuses: Record<string, OppStatus>;
  custom: Opportunity[];
  hiddenCurated: string[];
  compare: string[];
  activity: Record<string, StudyDay>;
}

function loadPersisted(): Persisted | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Persisted) : null;
  } catch {
    return null;
  }
}

function emptyPersisted(): Persisted {
  return {
    settings: structuredClone(DEFAULT_SETTINGS),
    statuses: {},
    custom: [],
    hiddenCurated: [],
    compare: [],
    activity: {},
  };
}

function mergeSettings(base: Settings, incoming: Partial<Settings> | undefined): Settings {
  if (!incoming) return base;
  return {
    ...base,
    ...incoming,
    profile: { ...base.profile, ...(incoming.profile ?? {}) },
    appearance: { ...base.appearance, ...(incoming.appearance ?? {}) },
    music: { ...base.music, ...(incoming.music ?? {}) },
    discovery: { ...base.discovery, ...(incoming.discovery ?? {}) },
    study: { ...base.study, ...(incoming.study ?? {}) },
  };
}

function migratePersisted(p: Persisted | null): Persisted {
  if (!p) return emptyPersisted();
  return {
    settings: mergeSettings(structuredClone(DEFAULT_SETTINGS), p.settings),
    statuses: p.statuses ?? {},
    custom: p.custom ?? [],
    hiddenCurated: p.hiddenCurated ?? [],
    compare: p.compare ?? [],
    activity: p.activity ?? {},
  };
}

const DEFAULT_PLAYER: PlayerState = {
  connected: false,
  provider: "local",
  isPlaying: false,
  title: "Nothing playing",
  artist: "Connect a provider",
  album: "",
  artwork: "",
  progressMs: 0,
  durationMs: 0,
};

const LOCAL_DECK = [
  { title: "Midnight Static", artist: "Aetherline", album: "Demo Reel", artwork: "", durationMs: 214_000 },
  { title: "Glass Frequencies", artist: "Null Signal", album: "Demo Reel", artwork: "", durationMs: 189_000 },
  { title: "Orbit Drift", artist: "Solstice", album: "Demo Reel", artwork: "", durationMs: 252_000 },
];

export interface PlayerState {
  connected: boolean;
  provider: "spotify" | "spicetify" | "local";
  isPlaying: boolean;
  title: string;
  artist: string;
  album: string;
  artwork: string;
  progressMs: number;
  durationMs: number;
  device?: string;
  error?: string;
}

interface FocusState {
  mode: "focus" | "short" | "long";
  running: boolean;
  endsAt: number | null;
  remainingSec: number;
  label: string;
  cycle: number;
}

interface ContextValue {
  settings: Settings;
  patchSettings: (partial: Partial<Settings>) => void;
  patchProfile: (partial: Partial<Settings["profile"]>) => void;
  patchAppearance: (partial: Partial<Settings["appearance"]>) => void;
  patchMusic: (partial: Partial<MusicSettings>) => void;
  patchDiscovery: (partial: Partial<Settings["discovery"]>) => void;
  patchStudy: (partial: Partial<StudySettings>) => void;
  setCaffeine: (next: boolean) => void;
  interests: string[];
  toggleInterest: (tag: string) => void;
  setInterests: (tags: string[]) => void;
  opportunities: Opportunity[];
  statuses: Record<string, OppStatus>;
  setStatus: (id: string, status: OppStatus) => void;
  addCustom: (opp: Opportunity) => void;
  updateCustom: (opp: Opportunity) => void;
  deleteCustom: (id: string) => void;
  hiddenCurated: string[];
  hideCurated: (id: string) => void;
  restoreCurated: (id: string) => void;
  compare: string[];
  toggleCompare: (id: string) => void;
  clearCompare: () => void;
  player: PlayerState;
  playerError: string | null;
  connectSpotify: () => Promise<void>;
  disconnectSpotify: () => void;
  controlPlayer: (action: "playpause" | "next" | "previous" | "seek", positionMs?: number) => Promise<void>;
  seekLocal: (ms: number) => void;
  refreshPlayer: () => Promise<void>;
  toast: (msg: string, kind?: "info" | "success" | "error") => void;
  toasts: { id: string; msg: string; kind: string }[];
  dismissToast: (id: string) => void;
  focus: FocusState;
  startFocus: (mode?: "focus" | "short" | "long") => void;
  pauseFocus: () => void;
  resumeFocus: () => void;
  resetFocus: () => void;
  skipFocus: () => void;
  activity: Record<string, StudyDay>;
  recordSession: (seconds: number) => void;
}

const MiranaContext = createContext<ContextValue | null>(null);

export function MiranaProvider({ children }: { children: React.ReactNode }) {
  const initial = migratePersisted(loadPersisted());
  const [settings, setSettings] = useState<Settings>(initial.settings);
  const [statuses, setStatuses] = useState<Record<string, OppStatus>>(initial.statuses);
  const [custom, setCustom] = useState<Opportunity[]>(initial.custom);
  const [hiddenCurated, setHiddenCurated] = useState<string[]>(initial.hiddenCurated);
  const [compare, setCompare] = useState<string[]>(initial.compare);
  const [activity, setActivity] = useState<Record<string, StudyDay>>(initial.activity);
  const [player, setPlayer] = useState<PlayerState>({
    ...DEFAULT_PLAYER,
    provider: initial.settings.music.provider,
  });
  const [playerError, setPlayerError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<{ id: string; msg: string; kind: string }[]>([]);
  const [focus, setFocus] = useState<FocusState>({
    mode: "focus",
    running: false,
    endsAt: null,
    remainingSec: initial.settings.study.focusMinutes * 60,
    label: "Ready",
    cycle: 0,
  });

  const settingsRef = useRef(settings);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  const toast = useCallback((msg: string, kind: "info" | "success" | "error" = "info") => {
    const id = uid("toast");
    setToasts((t) => [...t, { id, msg, kind }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);

  const dismissToast = useCallback((id: string) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const patchSettings = useCallback((partial: Partial<Settings>) => {
    setSettings((s) => ({ ...s, ...partial }));
  }, []);
  const patchProfile = useCallback((partial: Partial<Settings["profile"]>) => {
    setSettings((s) => ({ ...s, profile: { ...s.profile, ...partial } }));
  }, []);
  const patchAppearance = useCallback((partial: Partial<Settings["appearance"]>) => {
    setSettings((s) => ({ ...s, appearance: { ...s.appearance, ...partial } }));
  }, []);
  const patchMusic = useCallback((partial: Partial<MusicSettings>) => {
    setSettings((s) => ({ ...s, music: { ...s.music, ...partial } }));
  }, []);
  const patchDiscovery = useCallback((partial: Partial<Settings["discovery"]>) => {
    setSettings((s) => ({ ...s, discovery: { ...s.discovery, ...partial } }));
  }, []);
  const patchStudy = useCallback((partial: Partial<StudySettings>) => {
    setSettings((s) => ({ ...s, study: { ...s.study, ...partial } }));
  }, []);
  const setCaffeine = useCallback((next: boolean) => {
    setSettings((s) => ({ ...s, caffeine: next }));
  }, []);

  const interests = settings.interests;
  const setInterests = useCallback((tags: string[]) => setSettings((s) => ({ ...s, interests: tags })), []);
  const toggleInterest = useCallback((tag: string) => {
    setSettings((s) => {
      const has = s.interests.includes(tag);
      return { ...s, interests: has ? s.interests.filter((t) => t !== tag) : [...s.interests, tag] };
    });
  }, []);

  const opportunities = useMemo(() => {
    const curated = CURATED.filter((o) => !hiddenCurated.includes(o.id));
    return [...custom, ...curated];
  }, [custom, hiddenCurated]);

  const setStatus = useCallback((id: string, status: OppStatus) => {
    setStatuses((s) => ({ ...s, [id]: status }));
  }, []);
  const addCustom = useCallback((opp: Opportunity) => {
    setCustom((c) => [opp, ...c]);
  }, []);
  const updateCustom = useCallback((opp: Opportunity) => {
    setCustom((c) => c.map((x) => (x.id === opp.id ? opp : x)));
  }, []);
  const deleteCustom = useCallback((id: string) => {
    setCustom((c) => c.filter((x) => x.id !== id));
  }, []);
  const hideCurated = useCallback((id: string) => {
    setHiddenCurated((h) => (h.includes(id) ? h : [...h, id]));
    setStatuses((s) => ({ ...s, [id]: "hidden" }));
  }, []);
  const restoreCurated = useCallback((id: string) => {
    setHiddenCurated((h) => h.filter((x) => x !== id));
    setStatuses((s) => {
      const next = { ...s };
      if (next[id] === "hidden") delete next[id];
      return next;
    });
  }, []);
  const toggleCompare = useCallback((id: string) => {
    setCompare((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  }, []);
  const clearCompare = useCallback(() => setCompare([]), []);

  /* ─── persistence ─── */
  useEffect(() => {
    const payload: Persisted = {
      settings,
      statuses,
      custom,
      hiddenCurated,
      compare,
      activity,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      /* quota exceeded — ignore */
    }
  }, [settings, statuses, custom, hiddenCurated, compare, activity]);

  /* ─── appearance ─── */
  useEffect(() => {
    applyAppearance(settings.appearance);
  }, [settings.appearance]);

  /* ─── Spotify OAuth callback ─── */
  useEffect(() => {
    const cb = takeCallback();
    if (!cb) return;
    const clientId = settings.music.clientId;
    const redirectUri = settings.music.redirectUri || window.miranaDesktop?.redirectUri || `${window.location.origin}${window.location.pathname}`;
    if (!clientId) {
      toast("Spotify Client ID not set — open Settings → Music", "error");
      return;
    }
    completeLogin(clientId, redirectUri, cb.code, cb.state)
      .then(() => {
        toast("Connected to Spotify", "success");
        setPlayer((p) => ({ ...p, provider: "spotify", connected: true }));
        void refresh();
      })
      .catch((err) => toast(err instanceof Error ? err.message : "Login failed", "error"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refresh = useCallback(async () => {
    const m = settingsRef.current.music;
    setPlayerError(null);
    try {
      if (m.provider === "spotify") {
        const session = await ensureSession(m.clientId);
        if (!session) {
          setPlayer((p) => ({ ...p, connected: false }));
          return;
        }
        const state = await fetchSpotifyPlayer(m.clientId);
        if (state) setPlayer(state);
      } else if (m.provider === "spicetify") {
        const state = await readSpicetify(m.bridgeUrl, m.bridgeToken);
        setPlayer(state);
      } else {
        setPlayer((p) => ({ ...p, connected: true, provider: "local" }));
      }
    } catch (err) {
      setPlayerError(err instanceof Error ? err.message : "Player error");
    }
  }, []);

  const connectSpotify = useCallback(async () => {
    const m = settingsRef.current.music;
    const err = validateClientId(m.clientId);
    if (err) {
      toast(err, "error");
      return;
    }
    const redirectUri = m.redirectUri || defaultRedirectUri();
    if (!m.redirectUri) patchMusic({ redirectUri });
    if (m.provider !== "spotify") patchMusic({ provider: "spotify" });
    await beginLogin(m.clientId, redirectUri, m.scopes || DEFAULT_SCOPES);
  }, [patchMusic, toast]);

  const disconnectSpotify = useCallback(() => {
    clearSession();
    clearAuthAttempt();
    setPlayer({ ...DEFAULT_PLAYER, provider: settingsRef.current.music.provider });
    toast("Disconnected from Spotify", "info");
  }, [toast]);

  /* ─── player polling ─── */
  useEffect(() => {
    if (settings.music.provider === "local") {
      setPlayer((p) => ({ ...p, connected: true, provider: "local" }));
      return;
    }
    let timer: number | null = null;
    const poll = async () => {
      await refresh();
      timer = window.setTimeout(poll, (settings.music.pollSeconds || 5) * 1000);
    };
    void poll();
    return () => {
      if (timer) window.clearTimeout(timer);
    };
  }, [settings.music.provider, settings.music.pollSeconds, refresh]);

  const controlPlayer = useCallback(
    async (action: "playpause" | "next" | "previous" | "seek", positionMs?: number) => {
      const m = settingsRef.current.music;
      try {
        if (m.provider === "spotify") {
          await controlSpotify(action, m.clientId, positionMs);
        } else if (m.provider === "spicetify") {
          if (action === "seek") {
            /* Spicetify bridges rarely support seek — fall back to a no-op */
            return;
          }
          await controlSpicetify(action, m.bridgeUrl, m.bridgeToken);
        } else {
          /* local deck */
          if (action === "playpause") {
            setPlayer((p) => ({ ...p, isPlaying: !p.isPlaying }));
          } else if (action === "next") {
            setPlayer((p) => {
              const idx = LOCAL_DECK.findIndex((t) => t.title === p.title);
              const next = LOCAL_DECK[(idx + 1) % LOCAL_DECK.length];
              return { ...p, ...next, progressMs: 0, isPlaying: true };
            });
          } else if (action === "previous") {
            setPlayer((p) => {
              const idx = LOCAL_DECK.findIndex((t) => t.title === p.title);
              const next = LOCAL_DECK[(idx + LOCAL_DECK.length - 1) % LOCAL_DECK.length];
              return { ...p, ...next, progressMs: 0, isPlaying: true };
            });
          } else if (action === "seek") {
            seekLocal(positionMs ?? 0);
          }
          return;
        }
        await new Promise((r) => setTimeout(r, 250));
        await refresh();
      } catch (err) {
        setPlayerError(err instanceof Error ? err.message : "Control failed");
      }
    },
    [refresh],
  );

  const seekLocal = useCallback((ms: number) => {
    setPlayer((p) => ({ ...p, progressMs: ms }));
  }, []);

  /* local deck progress ticker */
  useEffect(() => {
    if (player.provider !== "local" || !player.isPlaying) return;
    const id = window.setInterval(() => {
      setPlayer((p) => {
        if (p.provider !== "local" || !p.isPlaying) return p;
        const next = p.progressMs + 1000;
        if (next >= p.durationMs) {
          const idx = LOCAL_DECK.findIndex((t) => t.title === p.title);
          const n = LOCAL_DECK[(idx + 1) % LOCAL_DECK.length];
          return { ...p, ...n, progressMs: 0, isPlaying: true };
        }
        return { ...p, progressMs: next };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [player.provider, player.isPlaying, player.title]);

  /* ─── focus timer ─── */
  const focusRef = useRef(focus);
  useEffect(() => {
    focusRef.current = focus;
  }, [focus]);

  useEffect(() => {
    if (!focus.running || !focus.endsAt) return;
    const id = window.setInterval(() => {
      const remaining = Math.max(0, Math.round((focus.endsAt! - Date.now()) / 1000));
      setFocus((f) => ({ ...f, remainingSec: remaining }));
      if (remaining <= 0) {
        /* phase complete */
        setFocus((f) => {
          const nextMode = f.mode === "focus" ? (f.cycle + 1 === 4 ? "long" : "short") : "focus";
          const nextCycle = f.mode === "focus" ? (f.cycle + 1) % 4 : f.cycle;
          if (f.mode === "focus") {
            const minutes = settingsRef.current.study.focusMinutes;
            recordSession(minutes * 60);
          }
          toast(
            f.mode === "focus" ? "Focus complete — take a break" : "Break over — back to focus",
            "success",
          );
          return {
            mode: nextMode,
            running: false,
            endsAt: null,
            remainingSec: phaseSeconds(nextMode, settingsRef.current.study),
            label: "Ready",
            cycle: nextCycle,
          };
        });
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [focus.running, focus.endsAt, toast]);

  const startFocus = useCallback((mode: "focus" | "short" | "long" = "focus") => {
    const secs = phaseSeconds(mode, settingsRef.current.study);
    setFocus({
      mode,
      running: true,
      endsAt: Date.now() + secs * 1000,
      remainingSec: secs,
      label: mode === "focus" ? "Focusing" : mode === "short" ? "Short break" : "Long break",
      cycle: focusRef.current.cycle,
    });
  }, []);

  const pauseFocus = useCallback(() => {
    setFocus((f) => ({ ...f, running: false, endsAt: null }));
  }, []);

  const resumeFocus = useCallback(() => {
    setFocus((f) => ({
      ...f,
      running: true,
      endsAt: Date.now() + f.remainingSec * 1000,
      label: f.mode === "focus" ? "Focusing" : f.mode === "short" ? "Short break" : "Long break",
    }));
  }, []);

  const resetFocus = useCallback(() => {
    setFocus((f) => ({
      ...f,
      running: false,
      endsAt: null,
      remainingSec: phaseSeconds(f.mode, settingsRef.current.study),
      label: "Ready",
    }));
  }, []);

  const skipFocus = useCallback(() => {
    setFocus((f) => {
      const nextMode = f.mode === "focus" ? (f.cycle + 1 === 4 ? "long" : "short") : "focus";
      const nextCycle = f.mode === "focus" ? (f.cycle + 1) % 4 : f.cycle;
      return {
        mode: nextMode,
        running: false,
        endsAt: null,
        remainingSec: phaseSeconds(nextMode, settingsRef.current.study),
        label: "Ready",
        cycle: nextCycle,
      };
    });
  }, []);

  const recordSession = useCallback((seconds: number) => {
    const key = dayKey(new Date());
    setActivity((a) => {
      const prev = a[key] ?? { seconds: 0, sessions: 0 };
      return { ...a, [key]: { seconds: prev.seconds + seconds, sessions: prev.sessions + 1 } };
    });
  }, []);

  const value: ContextValue = useMemo(
    () => ({
      settings,
      patchSettings,
      patchProfile,
      patchAppearance,
      patchMusic,
      patchDiscovery,
      patchStudy,
      setCaffeine,
      interests,
      toggleInterest,
      setInterests,
      opportunities,
      statuses,
      setStatus,
      addCustom,
      updateCustom,
      deleteCustom,
      hiddenCurated,
      hideCurated,
      restoreCurated,
      compare,
      toggleCompare,
      clearCompare,
      player,
      playerError,
      connectSpotify,
      disconnectSpotify,
      controlPlayer,
      seekLocal,
      refreshPlayer: refresh,
      toast,
      toasts,
      dismissToast,
      focus,
      startFocus,
      pauseFocus,
      resumeFocus,
      resetFocus,
      skipFocus,
      activity,
      recordSession,
    }),
    [
      settings,
      patchSettings,
      patchProfile,
      patchAppearance,
      patchMusic,
      patchDiscovery,
      patchStudy,
      setCaffeine,
      interests,
      toggleInterest,
      setInterests,
      opportunities,
      statuses,
      setStatus,
      addCustom,
      updateCustom,
      deleteCustom,
      hiddenCurated,
      hideCurated,
      restoreCurated,
      compare,
      toggleCompare,
      clearCompare,
      player,
      playerError,
      connectSpotify,
      disconnectSpotify,
      controlPlayer,
      seekLocal,
      refresh,
      toast,
      toasts,
      dismissToast,
      focus,
      startFocus,
      pauseFocus,
      resumeFocus,
      resetFocus,
      skipFocus,
      activity,
      recordSession,
    ],
  );

  return <MiranaContext.Provider value={value}>{children}</MiranaContext.Provider>;
}

export function useMirana() {
  const ctx = useContext(MiranaContext);
  if (!ctx) throw new Error("useMirana must be used inside MiranaProvider");
  return ctx;
}
