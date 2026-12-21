import {
  Bell,
  Bookmark,
  Command,
  Cpu,
  LayoutGrid,
  Menu,
  Monitor,
  Music2,
  Orbit,
  Plus,
  Power,
  Search,
  Settings as SettingsIcon,
  Target,
  Timer,
} from "lucide-react";
import { useState } from "react";
import { useMirana } from "../lib/store";
import { THEMES } from "../lib/theme";
import { cn } from "../lib/utils";
import type { ThemeId } from "../lib/types";

export const NAV = [
  { id: "desktop", label: "Desktop", icon: Monitor },
  { id: "dashboard", label: "Dashboard", icon: LayoutGrid },
  { id: "focus", label: "Focus", icon: Timer },
  { id: "hunter", label: "Opportunity Hunter", icon: Target },
  { id: "universe", label: "My Universe", icon: Orbit },
  { id: "playing", label: "Now Playing", icon: Music2 },
  { id: "search", label: "Search", icon: Search },
  { id: "settings", label: "Settings", icon: SettingsIcon },
] as const;

export function Sidebar({
  route,
  onNavigate,
  onOpenPalette,
  onAdd,
  open,
  onClose,
}: {
  route: string;
  onNavigate: (r: string) => void;
  onOpenPalette: () => void;
  onAdd: () => void;
  open: boolean;
  onClose: () => void;
}) {
  const { settings, patchAppearance, setCaffeine, player, statuses } = useMirana();
  const savedCount = Object.values(statuses).filter((s) => s === "saved").length;
  const themeIds = Object.keys(THEMES) as ThemeId[];

  return (
    <aside className={cn("sidebar", open && "open")}>
      <div className="brand">
        <div className="brand-mark">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M4 19V6l8 8 8-8v13" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          </svg>
        </div>
        <div className="brand-copy">
          <div className="brand-name">MIRANA</div>
          <div className="brand-sub">Your Personal Digital Universe</div>
        </div>
      </div>

      <nav className="nav">
        <div className="nav-label">Workspace</div>
        {NAV.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              className={cn("nav-item", route === item.id && "active")}
              onClick={() => {
                onNavigate(item.id);
                onClose();
              }}
              title={item.label}
            >
              <Icon size={15} strokeWidth={1.7} />
              <span>{item.label}</span>
              {item.id === "universe" && savedCount > 0 ? <span className="nav-badge">{savedCount}</span> : null}
            </button>
          );
        })}
        <button className="nav-item" onClick={() => { onAdd(); onClose(); }}>
          <Plus size={15} strokeWidth={1.7} />
          <span>Add opportunity</span>
        </button>
        <button className="nav-item" onClick={() => { onOpenPalette(); onClose(); }}>
          <Command size={15} strokeWidth={1.7} />
          <span>Command palette</span>
          <span className="nav-badge">⌘K</span>
        </button>
      </nav>

      <div className="sidebar-bottom">
        {settings.music.showInSidebar ? (
          <button className="mini-player" onClick={() => onNavigate("playing")} title="Open Now Playing">
            <div
              className="mini-art"
              style={player.artwork ? { backgroundImage: `url("${player.artwork}")` } : undefined}
            />
            <div className="mini-copy">
              <div className="mini-label">{player.isPlaying ? "Now playing" : "Paused"}</div>
              <div className="mini-title">{player.connected ? player.title : "Nothing playing"}</div>
              <div className="mini-sub">{player.connected ? player.artist : "Connect Spotify"}</div>
            </div>
          </button>
        ) : null}

        <div className="quick">
          <div className="quick-title">Quick controls</div>
          <div className="quick-row">
            <span className="flex" style={{ gap: 6 }}>
              <span className="dot" style={{ width: 5, height: 5, borderRadius: 99, background: settings.caffeine ? "var(--ok)" : "var(--muted)" }} />
              Caffeine {settings.caffeine ? "on" : "off"}
            </span>
            <button onClick={() => setCaffeine(!settings.caffeine)} aria-label="Toggle caffeine">
              <Power size={12} />
            </button>
          </div>
          <div className="quick-row">
            <span className="flex" style={{ gap: 6 }}>
              <Music2 size={10} />
              {settings.music.provider === "spotify" ? "Spotify" : settings.music.provider === "spicetify" ? "Spicetify" : "Local deck"}
            </span>
            <button onClick={() => onNavigate("settings")} aria-label="Music settings">
              <Cpu size={12} />
            </button>
          </div>
          <div className="quick-row">
            <span>Theme</span>
            <select
              className="mono"
              style={{
                background: "transparent",
                border: "none",
                color: "var(--accent)",
                fontSize: 10,
                cursor: "pointer",
                outline: "none",
                padding: 0,
                textAlign: "right",
              }}
              value={settings.appearance.theme}
              onChange={(e) => patchAppearance({ theme: e.target.value as ThemeId })}
            >
              {themeIds.map((id) => (
                <option key={id} value={id} style={{ background: "#111", color: "#eee" }}>
                  {THEMES[id].label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="sidebar-foot">
          <div>Local profile</div>
          <div>Local-first · no telemetry</div>
        </div>
      </div>
    </aside>
  );
}

export function TopBar({
  route,
  onOpenPalette,
  onOpenAdd,
  onToggleSidebar,
}: {
  route: string;
  onOpenPalette: () => void;
  onOpenAdd: () => void;
  onToggleSidebar: () => void;
}) {
  const { settings, setCaffeine, statuses } = useMirana();
  const [notifOpen, setNotifOpen] = useState(false);
  const closing = Object.values(statuses).filter((s) => s === "saved").length;
  const label = NAV.find((n) => n.id === route)?.label ?? "Desktop";

  return (
    <header className="topbar">
      <button className="icon-btn menu-btn" onClick={onToggleSidebar} aria-label="Toggle navigation">
        <Menu size={15} />
      </button>
      <div className="crumb">
        MIRANA <span style={{ margin: "0 7px", opacity: 0.4 }}>/</span> <b>{label}</b>
      </div>

      <button className="searchbar" onClick={onOpenPalette} aria-label="Open search">
        <Search size={13} />
        <span>Search MIRANA…</span>
        <span className="kbd">Ctrl K</span>
      </button>

      <div className="top-actions">
        <span className="pill mode-pill">
          <span className="dot live" />
          Local mode
        </span>
        <button className={cn("pill", settings.caffeine && "on")} onClick={() => setCaffeine(!settings.caffeine)}>
          <Cpu size={12} />
          Caffeine
        </button>
        <button className="pill" onClick={onOpenAdd}>
          <Plus size={12} />
          Add
        </button>
        <div style={{ position: "relative" }}>
          <button className="icon-btn" onClick={() => setNotifOpen((v) => !v)} aria-label="Notifications">
            <Bell size={14} />
            {closing > 0 ? (
              <span
                style={{
                  position: "absolute",
                  top: 6,
                  right: 7,
                  width: 5,
                  height: 5,
                  borderRadius: 99,
                  background: "var(--accent)",
                }}
              />
            ) : null}
          </button>
          {notifOpen ? (
            <div
              className="panel"
              style={{ position: "absolute", right: 0, top: 42, width: 260, zIndex: 60, fontSize: 11.5 }}
              onMouseLeave={() => setNotifOpen(false)}
            >
              <div className="eyebrow" style={{ marginBottom: 8 }}>Notifications</div>
              <div className="muted" style={{ lineHeight: 1.6 }}>
                {closing > 0
                  ? `${closing} saved opportunit${closing === 1 ? "y is" : "ies are"} waiting for a decision.`
                  : "No pending deadlines. Your universe is quiet."}
              </div>
              <div style={{ marginTop: 10 }}>
                <button className="btn small" onClick={() => setNotifOpen(false)}>Dismiss</button>
              </div>
            </div>
          ) : null}
        </div>
        <span className="pill" title="Everything stays on this device">
          <Bookmark size={11} />
          {Object.values(statuses).filter((s) => s === "applied").length} applied
        </span>
      </div>
    </header>
  );
}
