import { useEffect, useState } from "react";
import { Coffee, Pause, Play, RotateCcw, SkipForward, Target, Timer } from "lucide-react";
import { ActivityPortfolio } from "../components/ActivityPortfolio";
import { useMirana } from "../lib/store";
import { dayKey, formatFocus, mmssClock, phaseSeconds, type FocusMode } from "../lib/study";
import { cn } from "../lib/utils";

const MODES: { id: FocusMode; label: string }[] = [
  { id: "focus", label: "Focus" },
  { id: "short", label: "Short break" },
  { id: "long", label: "Long break" },
];

const RING_RADIUS = 46;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function FocusPage() {
  const {
    focus,
    settings,
    activity,
    startFocus,
    pauseFocus,
    resetFocus,
    skipFocus,
    setFocusMode,
    setFocusLabel,
    patchStudy,
  } = useMirana();

  /* Refresh "today" while the page stays open across midnight. */
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const study = settings.study;
  const todayKey = dayKey(now);
  const today = activity[todayKey] ?? { seconds: 0, sessions: 0 };
  const goalSeconds = Math.max(1, study.dailyGoalMinutes * 60);
  const goalPct = Math.min(100, Math.round((today.seconds / goalSeconds) * 100));

  const phaseTotal = phaseSeconds(focus.mode, study);
  const progress = phaseTotal > 0 ? Math.min(1, Math.max(0, 1 - focus.remainingSec / phaseTotal)) : 0;
  const modeLabel = MODES.find((m) => m.id === focus.mode)?.label ?? "Focus";
  const nextBreak = focus.cycle >= 3 ? "long break" : "short break";

  const clampNumber = (value: string, min: number, max: number, fallback: number) => {
    const n = Number(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, Math.round(n)));
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Focus</h1>
          <p>Study in timed rounds, keep a daily goal, and watch your activity portfolio fill up.</p>
        </div>
        <div className="head-actions">
          <span className="pill">
            <Timer size={12} />
            {focus.running ? `${modeLabel} · running` : `${modeLabel} · ready`}
          </span>
        </div>
      </div>

      <div className="widget-grid">
        <div className="span-7 panel">
          <div className="panel-head">
            <div>
              <h2 className="section-title">Focus timer</h2>
              <p className="section-sub">
                A session counts when the timer reaches zero. Round {focus.cycle + 1} of 4 ends with a {nextBreak}.
              </p>
            </div>
            {focus.mode === "focus" ? (
              <span className="tag accent">
                <Target size={10} /> study
              </span>
            ) : (
              <span className="tag">
                <Coffee size={10} /> break
              </span>
            )}
          </div>

          <div className="chip-row" style={{ justifyContent: "center" }}>
            {MODES.map((m) => (
              <button
                key={m.id}
                className={cn("chip", focus.mode === m.id && "active")}
                onClick={() => setFocusMode(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="focus-ring">
            <svg viewBox="0 0 108 108" aria-hidden>
              <circle className="focus-ring-track" cx="54" cy="54" r={RING_RADIUS} />
              <circle
                className="focus-ring-bar"
                cx="54"
                cy="54"
                r={RING_RADIUS}
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={RING_CIRCUMFERENCE * (1 - progress)}
              />
            </svg>
            <div>
              <div className="focus-time">{mmssClock(focus.remainingSec)}</div>
              <div className="focus-mode-label">{modeLabel}</div>
            </div>
          </div>

          <div className="focus-controls">
            <button className="btn primary" onClick={() => (focus.running ? pauseFocus() : startFocus())}>
              {focus.running ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" />}
              {focus.running ? "Pause" : focus.remainingSec < phaseTotal ? "Resume" : "Start"}
            </button>
            <button className="btn" onClick={resetFocus}>
              <RotateCcw size={13} /> Reset
            </button>
            <button className="btn ghost" onClick={skipFocus}>
              <SkipForward size={13} /> Skip phase
            </button>
          </div>

          <div className="field" style={{ marginTop: 18, marginBottom: 0 }}>
            <label>What are you studying?</label>
            <input
              className="input"
              value={focus.label}
              onChange={(e) => setFocusLabel(e.target.value)}
              placeholder="e.g. Data structures, chapter 4"
              maxLength={80}
            />
          </div>
        </div>

        <div className="span-5 panel">
          <div className="panel-head">
            <div>
              <h2 className="section-title">Today</h2>
              <p className="section-sub">{now.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}</p>
            </div>
            <span className="tag">{goalPct}% of goal</span>
          </div>

          <div className="focus-meta">
            <div>
              <span className="eyebrow">Studied today</span>
              <b>{formatFocus(today.seconds)}</b>
            </div>
            <div>
              <span className="eyebrow">Sessions today</span>
              <b>{today.sessions}</b>
            </div>
          </div>

          <div className="focus-goal">
            <div className="flex between" style={{ fontSize: 11 }}>
              <span className="muted">Daily goal</span>
              <span className="muted">
                {formatFocus(today.seconds)} / {formatFocus(study.dailyGoalMinutes * 60)}
              </span>
            </div>
            <div className="focus-goal-bar">
              <i style={{ width: `${goalPct}%` }} />
            </div>
          </div>

          <div className="focus-settings" style={{ marginTop: 18 }}>
            <div>
              <label htmlFor="study-focus">Focus (minutes)</label>
              <input
                id="study-focus"
                className="input"
                type="number"
                min={5}
                max={180}
                value={study.focusMinutes}
                onChange={(e) => patchStudy({ focusMinutes: clampNumber(e.target.value, 5, 180, study.focusMinutes) })}
              />
            </div>
            <div>
              <label htmlFor="study-goal">Daily goal (minutes)</label>
              <input
                id="study-goal"
                className="input"
                type="number"
                min={10}
                max={960}
                step={10}
                value={study.dailyGoalMinutes}
                onChange={(e) => patchStudy({ dailyGoalMinutes: clampNumber(e.target.value, 10, 960, study.dailyGoalMinutes) })}
              />
            </div>
            <div>
              <label htmlFor="study-short">Short break (minutes)</label>
              <input
                id="study-short"
                className="input"
                type="number"
                min={1}
                max={60}
                value={study.shortBreakMinutes}
                onChange={(e) => patchStudy({ shortBreakMinutes: clampNumber(e.target.value, 1, 60, study.shortBreakMinutes) })}
              />
            </div>
            <div>
              <label htmlFor="study-long">Long break (minutes)</label>
              <input
                id="study-long"
                className="input"
                type="number"
                min={1}
                max={90}
                value={study.longBreakMinutes}
                onChange={(e) => patchStudy({ longBreakMinutes: clampNumber(e.target.value, 1, 90, study.longBreakMinutes) })}
              />
            </div>
          </div>
          <div className="hint mt-16" style={{ fontSize: 10.5 }}>
            Lengths apply to the next phase you start. The timer keeps running while you visit other pages.
          </div>
        </div>

        <div className="span-12">
          <ActivityPortfolio activity={activity} />
        </div>
      </div>
    </div>
  );
}
