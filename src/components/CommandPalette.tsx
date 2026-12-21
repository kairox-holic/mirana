import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Bookmark,
  CalendarClock,
  Coffee,
  LayoutGrid,
  Monitor,
  Music2,
  Orbit,
  Palette,
  Plus,
  Search,
  Settings as SettingsIcon,
  Sparkles,
  Target,
  Timer,
} from "lucide-react";
import { useMirana } from "../lib/store";
import { THEMES } from "../lib/theme";
import { deadlineLabel, matchScore } from "../lib/utils";
import type { Opportunity, ThemeId } from "../lib/types";

interface PaletteAction {
  id: string;
  label: string;
  hint: string;
  icon: typeof Search;
  run: () => void;
}

export function CommandPalette({
  open,
  onClose,
  onNavigate,
  onOpenOpp,
  onAdd,
}: {
  open: boolean;
  onClose: () => void;
  onNavigate: (route: string) => void;
  onOpenOpp: (opp: Opportunity) => void;
  onAdd: () => void;
}) {
  const { opportunities, interests, settings, setCaffeine, patchAppearance, toast } = useMirana();
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const navActions: PaletteAction[] = useMemo(
    () => [
      { id: "nav-desktop", label: "Desktop", hint: "Page", icon: Monitor, run: () => onNavigate("desktop") },
      { id: "nav-dashboard", label: "Dashboard", hint: "Page", icon: LayoutGrid, run: () => onNavigate("dashboard") },
      { id: "nav-focus", label: "Focus", hint: "Page", icon: Timer, run: () => onNavigate("focus") },
      { id: "nav-hunter", label: "Opportunity Hunter", hint: "Page", icon: Target, run: () => onNavigate("hunter") },
      { id: "nav-universe", label: "My Universe", hint: "Page", icon: Orbit, run: () => onNavigate("universe") },
      { id: "nav-playing", label: "Now Playing", hint: "Page", icon: Music2, run: () => onNavigate("playing") },
      { id: "nav-settings", label: "Settings", hint: "Page", icon: SettingsIcon, run: () => onNavigate("settings") },
      { id: "act-add", label: "Add an opportunity", hint: "Action", icon: Plus, run: onAdd },
      {
        id: "act-caffeine",
        label: settings.caffeine ? "Turn Caffeine off" : "Turn Caffeine on",
        hint: "Action",
        icon: Coffee,
        run: () => setCaffeine(!settings.caffeine),
      },
      {
        id: "act-theme",
        label: `Cycle theme (now ${THEMES[settings.appearance.theme].label})`,
        hint: "Action",
        icon: Palette,
        run: () => {
          const ids = Object.keys(THEMES) as ThemeId[];
          const next = ids[(ids.indexOf(settings.appearance.theme) + 1) % ids.length];
          patchAppearance({ theme: next });
          toast(`Theme → ${THEMES[next].label}`);
        },
      },
    ],
    [onNavigate, onAdd, settings.caffeine, settings.appearance.theme, setCaffeine, patchAppearance, toast],
  );

  const oppResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return opportunities
      .filter((o) =>
        [o.title, o.org, o.category, o.mode, ...o.tags].join(" ").toLowerCase().includes(q),
      )
      .sort((a, b) => matchScore(b, interests) - matchScore(a, interests))
      .slice(0, 6);
  }, [opportunities, query, interests]);

  const actions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...navActions].filter((a) => !q || a.label.toLowerCase().includes(q)).slice(0, 6);
  }, [navActions, query]);

  const total = oppResults.length + actions.length;

  useEffect(() => {
    if (index >= total) setIndex(0);
  }, [total, index]);

  if (!open) return null;

  const run = (i: number) => {
    if (i < oppResults.length) {
      const opp = oppResults[i];
      onClose();
      onOpenOpp(opp);
      return;
    }
    const action = actions[i - oppResults.length];
    onClose();
    action?.run();
  };

  return (
    <div className="overlay" style={{ alignItems: "flex-start", paddingTop: 0 }} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Command palette">
        <div className="flex" style={{ gap: 10, padding: "0 6px" }}>
          <Search size={16} className="muted" style={{ marginLeft: 10 }} />
          <input
            ref={inputRef}
            className="palette-input"
            placeholder="Search opportunities, pages or actions…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setIndex((i) => Math.min(total - 1, i + 1));
              }
              if (e.key === "ArrowUp") {
                e.preventDefault();
                setIndex((i) => Math.max(0, i - 1));
              }
              if (e.key === "Enter") {
                e.preventDefault();
                run(index);
              }
              if (e.key === "Escape") onClose();
            }}
          />
          <span className="kbd" style={{ flex: "none", marginRight: 8 }}>esc</span>
        </div>

        <div className="palette-list">
          {oppResults.length > 0 ? (
            <>
              <div className="nav-label" style={{ padding: "8px 11px 4px" }}>Opportunities</div>
              {oppResults.map((o, i) => (
                <button
                  key={o.id}
                  className={`palette-item ${index === i ? "active" : ""}`}
                  onMouseEnter={() => setIndex(i)}
                  onClick={() => run(i)}
                >
                  <CalendarClock size={13} className="muted" />
                  <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {o.title}
                  </span>
                  <small>{deadlineLabel(o.deadline)}</small>
                </button>
              ))}
            </>
          ) : null}

          {actions.length > 0 ? (
            <>
              <div className="nav-label" style={{ padding: "8px 11px 4px" }}>Go to / actions</div>
              {actions.map((a, i) => {
                const Icon = a.icon;
                const idx = i + oppResults.length;
                return (
                  <button
                    key={a.id}
                    className={`palette-item ${index === idx ? "active" : ""}`}
                    onMouseEnter={() => setIndex(idx)}
                    onClick={() => run(idx)}
                  >
                    <Icon size={13} className="muted" />
                    <span>{a.label}</span>
                    <small>{a.hint}</small>
                  </button>
                );
              })}
            </>
          ) : null}

          {total === 0 ? (
            <div className="palette-empty">
              <Bookmark size={16} style={{ opacity: 0.5, marginBottom: 6 }} />
              <div>No matches for “{query}”.</div>
            </div>
          ) : null}
        </div>

        <div className="between" style={{ padding: "8px 14px", borderTop: "1px solid var(--border)" }}>
          <span className="kbd-line">↑↓ navigate · ↵ open</span>
          <span className="kbd-line flex" style={{ gap: 4 }}>
            <Sparkles size={10} /> local index
            <ArrowRight size={10} />
            {opportunities.length}
          </span>
        </div>
      </div>
    </div>
  );
}
