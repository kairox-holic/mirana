import type { StudyDay, StudySettings } from "./types";

export type FocusMode = "focus" | "short" | "long";

export interface FocusTimer {
  mode: FocusMode;
  running: boolean;
  /** Epoch ms when the current phase ends; null while paused. */
  endsAt: number | null;
  remainingSec: number;
  label: string;
  /** Focus sessions finished in the current set of four. */
  cycle: number;
}

export type HeatLevel = 0 | 1 | 2 | 3 | 4;

export interface HeatCell {
  key: string;
  date: Date;
  seconds: number;
  level: HeatLevel;
  future: boolean;
}

/** Local calendar day, so a session counts on the day the user actually studied. */
export function dayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseDayKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y || 1970, (m || 1) - 1, d || 1);
}

export function phaseSeconds(mode: FocusMode, study: StudySettings): number {
  const mins =
    mode === "focus" ? study.focusMinutes : mode === "short" ? study.shortBreakMinutes : study.longBreakMinutes;
  const safe = Number.isFinite(mins) && mins > 0 ? mins : 1;
  return Math.round(safe * 60);
}

export function formatFocus(seconds: number): string {
  if (!seconds || seconds <= 0) return "0m";
  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

export function mmssClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

export function formatDay(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export interface StudyStats {
  totalSeconds: number;
  totalSessions: number;
  peakKey: string | null;
  peakSeconds: number;
  currentStreak: number;
  longestStreak: number;
  activeDays: number;
}

export function studyStats(activity: Record<string, StudyDay>, today = new Date()): StudyStats {
  const keys = Object.keys(activity)
    .filter((k) => (activity[k]?.seconds ?? 0) > 0)
    .sort();

  let totalSeconds = 0;
  let totalSessions = 0;
  let peakKey: string | null = null;
  let peakSeconds = 0;
  for (const key of keys) {
    const day = activity[key];
    totalSeconds += day.seconds;
    totalSessions += day.sessions;
    if (day.seconds > peakSeconds || (day.seconds === peakSeconds && peakKey !== null && key > peakKey)) {
      peakSeconds = day.seconds;
      peakKey = key;
    }
  }

  /* Longest run of active days. Round the gap so DST changes do not break a run. */
  let longestStreak = 0;
  let run = 0;
  let prev: number | null = null;
  for (const key of keys) {
    const t = parseDayKey(key).getTime();
    if (prev !== null && Math.round((t - prev) / 86_400_000) === 1) run += 1;
    else run = 1;
    if (run > longestStreak) longestStreak = run;
    prev = t;
  }

  /* Current streak: counts back from today, or from yesterday when today is still empty. */
  const active = new Set(keys);
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!active.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let currentStreak = 0;
  while (active.has(dayKey(cursor))) {
    currentStreak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return {
    totalSeconds,
    totalSessions,
    peakKey,
    peakSeconds,
    currentStreak,
    longestStreak,
    activeDays: keys.length,
  };
}

export function heatLevel(seconds: number): HeatLevel {
  if (seconds <= 0) return 0;
  const mins = seconds / 60;
  if (mins < 25) return 1;
  if (mins < 60) return 2;
  if (mins < 120) return 3;
  return 4;
}

/** 53 columns of weeks, Sunday on top, newest week last — like a year of activity squares. */
export function heatmapWeeks(
  activity: Record<string, StudyDay>,
  weeks = 53,
  today = new Date(),
): HeatCell[][] {
  const end = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const start = new Date(end);
  start.setDate(end.getDate() - end.getDay() - (weeks - 1) * 7);
  const todayKey = dayKey(end);

  const cols: HeatCell[][] = [];
  for (let w = 0; w < weeks; w++) {
    const col: HeatCell[] = [];
    for (let d = 0; d < 7; d++) {
      const date = new Date(start);
      date.setDate(start.getDate() + w * 7 + d);
      const key = dayKey(date);
      const seconds = activity[key]?.seconds ?? 0;
      col.push({ key, date, seconds, level: heatLevel(seconds), future: key > todayKey });
    }
    cols.push(col);
  }
  return cols;
}
