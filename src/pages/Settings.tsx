import { useRef, useState } from "react";
import {
  Check,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Info,
  Layers,
  Music2,
  Palette,
  Plus,
  RefreshCw,
  Rss,
  Shield,
  SlidersHorizontal,
  Trash2,
  Upload,
  User,
} from "lucide-react";
import { useMirana } from "../lib/store";
import { defaultRedirectUri, validateClientId } from "../lib/spotify";
import { ACCENT_SWATCHES, THEMES, WALLPAPERS } from "../lib/theme";
import { CATEGORIES, INTEREST_LIBRARY, MODES, type Category, type Mode, type SortKey, type ThemeId } from "../lib/types";
import { cn, uid } from "../lib/utils";
import { Field, RowToggle, SectionCard } from "../components/ui";

const TABS = [
  { id: "profile", label: "Profile", icon: User },
  { id: "interests", label: "Interests", icon: Layers },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "wallpapers", label: "Wallpapers", icon: ImageIcon },
  { id: "music", label: "Music + Spotify", icon: Music2 },
  { id: "discovery", label: "Discovery", icon: SlidersHorizontal },
  { id: "data", label: "Data & privacy", icon: Shield },
  { id: "about", label: "About", icon: Info },
] as const;

type TabId = (typeof TABS)[number]["id"];

export function SettingsPage({ initialTab }: { initialTab?: string }) {
  const [tab, setTab] = useState<TabId>((TABS.find((t) => t.id === initialTab)?.id ?? "profile") as TabId);

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Settings</h1>
          <p>Everything is adjustable, and everything is stored on this device.</p>
        </div>
      </div>
      <div className="settings-grid">
        <nav className="settings-nav">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button key={t.id} className={cn(tab === t.id && "active")} onClick={() => setTab(t.id)}>
                <Icon size={13} />
                {t.label}
              </button>
            );
          })}
        </nav>
        <div className="settings-body">
          {tab === "profile" ? <ProfileTab /> : null}
          {tab === "interests" ? <InterestsTab /> : null}
          {tab === "appearance" ? <AppearanceTab /> : null}
          {tab === "wallpapers" ? <WallpapersTab /> : null}
          {tab === "music" ? <MusicTab /> : null}
          {tab === "discovery" ? <DiscoveryTab /> : null}
          {tab === "data" ? <DataTab /> : null}
          {tab === "about" ? <AboutTab /> : null}
        </div>
      </div>
    </div>
  );
}

function ProfileTab() {
  const { settings, patchProfile } = useMirana();
  const saveHint = "saved automatically";
  const p = settings.profile;
  return (
    <>
      <SectionCard title="Your local profile" desc="Used for greetings and nothing else. No account, no upload.">
        <div className="split">
          <Field label="Name">
            <input className="input" value={p.name} onChange={(e) => patchProfile({ name: e.target.value })} />
          </Field>
          <Field label="Handle">
            <input className="input" value={p.handle} onChange={(e) => patchProfile({ handle: e.target.value })} />
          </Field>
        </div>
        <Field label="Headline">
          <input className="input" value={p.headline} onChange={(e) => patchProfile({ headline: e.target.value })} />
        </Field>
        <div className="split">
          <Field label="Location">
            <input className="input" value={p.location} onChange={(e) => patchProfile({ location: e.target.value })} />
          </Field>
          <Field label="Avatar image URL" hint="Shown only inside MIRANA.">
            <input className="input" value={p.avatar} onChange={(e) => patchProfile({ avatar: e.target.value })} placeholder="https://" />
          </Field>
        </div>
        <div className="flex between" style={{ fontSize: 11, color: "var(--muted)" }}>
          <span className="kbd-line">{saveHint}</span>
          <span className="accent">local only</span>
        </div>
      </SectionCard>

      <SectionCard title="Preview" desc="How your desktop greets you.">
        <div className="hero" style={{ minHeight: 180, marginBottom: 0 }}>
          <div className="hero-top">
            <span>MIRANA · DESKTOP</span>
            <span>{p.location || "PLANET EARTH"}</span>
          </div>
          <h2 className="hero-greet" style={{ marginBottom: 2 }}>Good evening, {p.name || "traveller"}.</h2>
          <p className="hero-line">{p.headline || "Add a headline."} <span className="mono tiny">· {p.handle}</span></p>
        </div>
      </SectionCard>
    </>
  );
}

function InterestsTab() {
  const { settings, toggleInterest } = useMirana();
  return (
    <SectionCard
      title="Interests"
      desc="These tags drive the match score, the ranking and the “Matches …” line on every card."
    >
      <div className="interest-grid">
        {INTEREST_LIBRARY.map((tag) => {
          const active = settings.interests.includes(tag);
          return (
            <button key={tag} className={cn("chip", active && "active")} onClick={() => toggleInterest(tag)}>
              {active ? <Check size={10} /> : <Plus size={10} />}
              {tag}
            </button>
          );
        })}
      </div>
      <div className="hint mt-16" style={{ fontSize: 11, color: "var(--muted)" }}>
        {settings.interests.length} selected · saved locally
      </div>
    </SectionCard>
  );
}

function AppearanceTab() {
  const { settings, patchAppearance } = useMirana();
  const a = settings.appearance;
  return (
    <>
      <SectionCard title="Theme" desc="Each theme is a full token set: background, glass, borders and accents.">
        <div className="theme-grid">
          {(Object.keys(THEMES) as ThemeId[]).map((id) => {
            const t = THEMES[id];
            return (
              <button
                key={id}
                className={cn("theme-card", a.theme === id && "active")}
                onClick={() => patchAppearance({ theme: id })}
              >
                <div className="theme-preview" style={{ background: t.swatch[0] }}>
                  <i style={{ background: t.swatch[1], flex: 2 }} />
                  <i style={{ background: t.swatch[2] }} />
                </div>
                <b>{t.label}</b>
                <small>{t.description}</small>
              </button>
            );
          })}
        </div>
      </SectionCard>

      <SectionCard title="Accent" desc="Override the theme accent. Leave on theme default for the intended palette.">
        <div className="swatch-row">
          <button
            className={cn("chip", a.accent === "" && "active")}
            onClick={() => patchAppearance({ accent: "" })}
          >
            Theme default
          </button>
          {ACCENT_SWATCHES.map((c) => (
            <button
              key={c}
              className={cn("swatch", a.accent === c && "active")}
              style={{ background: c }}
              onClick={() => patchAppearance({ accent: c })}
              aria-label={`Accent ${c}`}
            />
          ))}
          <label className="swatch" style={{ display: "grid", placeItems: "center", overflow: "hidden" }}>
            <input
              type="color"
              value={a.accent || "#b9b5ff"}
              onChange={(e) => patchAppearance({ accent: e.target.value })}
              style={{ width: 40, height: 40, border: "none", background: "none", cursor: "pointer" }}
              aria-label="Custom accent"
            />
          </label>
        </div>
      </SectionCard>

      <SectionCard title="Type & shape" desc="Typeface, scale, density and corner radius apply instantly.">
        <div className="triple">
          <Field label="Interface font">
            <select className="select" value={a.font} onChange={(e) => patchAppearance({ font: e.target.value as typeof a.font })}>
              <option value="inter">Inter (sans)</option>
              <option value="mono">JetBrains Mono</option>
              <option value="serif">Instrument Serif</option>
            </select>
          </Field>
          <Field label="Density">
            <select className="select" value={a.density} onChange={(e) => patchAppearance({ density: e.target.value as typeof a.density })}>
              <option value="compact">Compact</option>
              <option value="cozy">Cozy</option>
              <option value="roomy">Roomy</option>
            </select>
          </Field>
          <Field label={`Scale ${Math.round(a.fontScale * 100)}%`} hint="Tip: press Ctrl and + or − anywhere to zoom the text, Ctrl 0 to reset.">
            <input
              className="range"
              type="range"
              min={0.75}
              max={1.5}
              step={0.05}
              value={a.fontScale}
              onChange={(e) => patchAppearance({ fontScale: Number(e.target.value) })}
            />
          </Field>
        </div>
        <div className="triple">
          <Field label={`Corner radius ${a.radius}px`}>
            <input className="range" type="range" min={4} max={26} value={a.radius} onChange={(e) => patchAppearance({ radius: Number(e.target.value) })} />
          </Field>
          <Field label={`Glow ${a.glow}%`}>
            <input className="range" type="range" min={0} max={100} value={a.glow} onChange={(e) => patchAppearance({ glow: Number(e.target.value) })} />
          </Field>
          <Field label={`Glass blur ${a.glass}%`}>
            <input className="range" type="range" min={0} max={100} value={a.glass} onChange={(e) => patchAppearance({ glass: Number(e.target.value) })} />
          </Field>
        </div>
        <RowToggle title="Pixel texture" sub="Fine CRT-style dot and scanline overlay." on={a.pixel} onChange={(v) => patchAppearance({ pixel: v })} />
        <RowToggle title="Show sidebar" sub="Turn off for an icon-only rail." on={a.sidebar} onChange={(v) => patchAppearance({ sidebar: v })} />
      </SectionCard>
    </>
  );
}

function WallpapersTab() {
  const { settings, patchAppearance } = useMirana();
  const a = settings.appearance;
  return (
    <SectionCard title="Wallpapers" desc="Bundled art, or any image URL you like. Opacity is yours too.">
      <div className="wallpaper-grid">
        {WALLPAPERS.map((w) => (
          <button
            key={w.id}
            className={cn("wallpaper-card", (a.wallpaper || "") === w.url && "active")}
            onClick={() => patchAppearance({ wallpaper: w.url })}
          >
            <div
              className="wallpaper-thumb"
              style={{
                backgroundImage: w.url ? `url("${w.url}")` : undefined,
                background: w.url ? undefined : "repeating-linear-gradient(45deg, var(--panel-soft) 0 6px, transparent 6px 12px)",
              }}
            />
            <span>{w.label}</span>
          </button>
        ))}
      </div>
      <div className="mt-16">
        <Field label="Custom wallpaper URL" hint="Local paths and remote image URLs both work.">
          <input
            className="input"
            value={a.wallpaper}
            onChange={(e) => patchAppearance({ wallpaper: e.target.value })}
            placeholder="https://… or /wallpapers/koi.jpg"
          />
        </Field>
        <Field label={`Dim ${a.wallpaperDim}%`} hint="Higher means the wallpaper sits further back behind your panels.">
          <input
            className="range"
            type="range"
            min={0}
            max={100}
            value={a.wallpaperDim}
            onChange={(e) => patchAppearance({ wallpaperDim: Number(e.target.value) })}
          />
        </Field>
      </div>
    </SectionCard>
  );
}

function MusicTab() {
  const {
    settings,
    patchMusic,
    connectSpotify,
    disconnectSpotify,
    refreshPlayer,
    playerError,
  } = useMirana();
  const m = settings.music;
  const redirect = m.redirectUri || defaultRedirectUri();
  const clientProblem = m.clientId.trim() ? validateClientId(m.clientId) : null;

  return (
    <>
      <SectionCard title="Playback source" desc="MIRANA never proxies your audio — it only reads state and sends transport commands.">
        <div className="triple">
          {(
            [
              { id: "spotify", title: "Spotify Web API", sub: "OAuth PKCE in the browser" },
              { id: "spicetify", title: "Spicetify bridge", sub: "Desktop client, local socket" },
              { id: "local", title: "Local demo deck", sub: "No account, simulated" },
            ] as const
          ).map((p) => (
            <button
              key={p.id}
              className={cn("theme-card", m.provider === p.id && "active")}
              onClick={() => patchMusic({ provider: p.id })}
              style={{ textAlign: "left" }}
            >
              <b>{p.title}</b>
              <small>{p.sub}</small>
            </button>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Spotify" desc="Create an app in the Spotify developer dashboard, add the redirect URI, then connect.">
        <Field label="Client ID" hint="Public client ID only — 32 letters and numbers. A Soloist key that starts with spak_ is not a Client ID. No secret is stored.">
          <input className="input mono" value={m.clientId} onChange={(e) => patchMusic({ clientId: e.target.value })} placeholder="32 letters and numbers" spellCheck={false} />
        </Field>
        {clientProblem ? (
          <div className="small" style={{ color: "var(--danger)", lineHeight: 1.55, marginTop: -8, marginBottom: 14 }}>
            {clientProblem}
          </div>
        ) : null}
        <Field label="Redirect URI" hint="Must match exactly in the Spotify dashboard. In the desktop app the login page opens inside the MIRANA window — press Esc there to come back.">
          <input className="input mono" style={{ fontSize: 10.5 }} value={redirect} onChange={(e) => patchMusic({ redirectUri: e.target.value })} />
        </Field>
        <Field label="Scopes">
          <input className="input mono" style={{ fontSize: 10 }} value={m.scopes} onChange={(e) => patchMusic({ scopes: e.target.value })} spellCheck={false} />
        </Field>
        <div className="flex wrap">
          <button className="btn primary" onClick={() => void connectSpotify()}>
            {m.clientId ? "Connect Spotify" : "Add a client ID first"}
          </button>
          <button className="btn" onClick={() => void refreshPlayer()}>Refresh state</button>
          <button className="btn danger" onClick={disconnectSpotify}>Disconnect</button>
          <a className="btn ghost" href="https://developer.spotify.com/dashboard" target="_blank" rel="noreferrer">
            <ExternalLink size={12} /> Dashboard
          </a>
        </div>
        <div className="hint mt-16">
          Premium is required by Spotify for playback control. Reading currently-playing works while any device is active.
        </div>
      </SectionCard>

      <SectionCard title="Spicetify bridge" desc="Spicetify extensions expose player state over a local socket; MIRANA connects to that bridge.">
        <Field label="Bridge URL">
          <input className="input mono" value={m.bridgeUrl} onChange={(e) => patchMusic({ bridgeUrl: e.target.value })} placeholder="ws://127.0.0.1:9090" spellCheck={false} />
        </Field>
        <Field label="Bridge token">
          <input className="input mono" value={m.bridgeToken} onChange={(e) => patchMusic({ bridgeToken: e.target.value })} placeholder="optional api key" spellCheck={false} />
        </Field>
        <div className="code-block">{`// expected snapshot (any of these shapes work)
{ "item": { "name": "Song", "artists": [{ "name": "Artist" }],
            "album": { "images": [{ "url": "https://…" }] }, "duration_ms": 169000 },
  "isPlaying": true, "progress": 72000 }

{ "title": "Song", "artist": "Artist", "isPlaying": false,
  "progress_ms": 12000, "duration_ms": 169000 }`}</div>
        <div className="flex wrap mt-16">
          <button className="btn" onClick={() => void refreshPlayer()}>
            <RefreshCw size={12} /> Test bridge
          </button>
        </div>
        {playerError ? <div className="small mt-16" style={{ color: "var(--danger)" }}>{playerError}</div> : null}
      </SectionCard>

      <SectionCard title="Player behaviour">
        <Field label={`Poll every ${m.pollSeconds}s`}>
          <input
            className="range"
            type="range"
            min={3}
            max={30}
            value={m.pollSeconds}
            onChange={(e) => patchMusic({ pollSeconds: Number(e.target.value) })}
          />
        </Field>
        <RowToggle title="Spin the artwork" sub="Vinyl rotation while playing." on={m.vinyl} onChange={(v) => patchMusic({ vinyl: v })} />
        <RowToggle title="Show mini player in sidebar" on={m.showInSidebar} onChange={(v) => patchMusic({ showInSidebar: v })} />
      </SectionCard>
    </>
  );
}

function DiscoveryTab() {
  const {
    settings,
    patchDiscovery,
    addSource,
    removeSource,
    syncSource,
    busy,
  } = useMirana();
  const d = settings.discovery;
  const [form, setForm] = useState({ name: "", url: "", kind: "json" as "json" | "rss" });

  const toggleCategory = (c: Category) =>
    patchDiscovery({
      categories: d.categories.includes(c) ? d.categories.filter((x) => x !== c) : [...d.categories, c],
    });

  return (
    <>
      <SectionCard title="Formats" desc="Only the formats you actually want will appear anywhere in MIRANA.">
        {MODES.map((mode) => (
          <RowToggle
            key={mode}
            title={`${mode} events`}
            on={mode === "Online" ? d.online : mode === "Offline" ? d.offline : d.hybrid}
            onChange={(v) =>
              patchDiscovery(mode === "Online" ? { online: v } : mode === "Offline" ? { offline: v } : { hybrid: v })
            }
          />
        ))}
      </SectionCard>

      <SectionCard title="Opportunity types" desc="Hackathon-first by default. Add or drop types as you like.">
        <div className="interest-grid">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              className={cn("chip", d.categories.includes(c) && "active")}
              onClick={() => toggleCategory(c)}
            >
              {d.categories.includes(c) ? <Check size={10} /> : <Plus size={10} />}
              {c}
            </button>
          ))}
        </div>
        <div className="split mt-16">
          <Field label={`Minimum match · ${d.minMatch}%`}>
            <input
              className="range"
              type="range"
              min={0}
              max={90}
              step={5}
              value={d.minMatch}
              onChange={(e) => patchDiscovery({ minMatch: Number(e.target.value) })}
            />
          </Field>
          <Field label="Default sort">
            <select className="select" value={d.sort} onChange={(e) => patchDiscovery({ sort: e.target.value as SortKey })}>
              <option value="match">Best match</option>
              <option value="deadline">Closing soonest</option>
              <option value="newest">Newest first</option>
              <option value="alpha">A → Z</option>
            </select>
          </Field>
        </div>
        <RowToggle
          title="Hide expired opportunities"
          sub="Closed deadlines disappear from the feed; your saved items still open."
          on={d.hideExpired}
          onChange={(v) => patchDiscovery({ hideExpired: v })}
        />
      </SectionCard>

      <SectionCard title="Custom sources" desc="Point MIRANA at any JSON endpoint or RSS feed that lists opportunities.">
        <div className="triple" style={{ gridTemplateColumns: "1fr 1.4fr 0.7fr" }}>
          <Field label="Name">
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="My calendar feed" />
          </Field>
          <Field label="URL">
            <input className="input mono" style={{ fontSize: 10.5 }} value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://…/opportunities.json" />
          </Field>
          <Field label="Format">
            <select className="select" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as "json" | "rss" })}>
              <option value="json">JSON</option>
              <option value="rss">RSS</option>
            </select>
          </Field>
        </div>
        <button
          className="btn"
          disabled={!form.name.trim() || !form.url.trim()}
          onClick={async () => {
            const source = { id: uid("src"), name: form.name.trim(), url: form.url.trim(), kind: form.kind, enabled: true };
            addSource(source);
            setForm({ name: "", url: "", kind: "json" });
            try {
              await syncSource(source);
            } catch {
              /* toast already surfaced */
            }
          }}
        >
          <Plus size={12} /> Add source
        </button>

        <div className="mt-16">
          {d.sources.length === 0 ? (
            <div className="small muted" style={{ lineHeight: 1.7 }}>
              No sources yet. The bundled catalogue still works offline. Remote sources must allow CORS from this origin —
              most static feeds do, some gateways do not.
            </div>
          ) : (
            d.sources.map((s) => (
              <div key={s.id} className="source-row">
                {s.kind === "rss" ? <Rss size={13} className="muted" /> : <Layers size={13} className="muted" />}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="src-name">{s.name}</div>
                  <div className="src-url">{s.url}</div>
                  <div className="tiny muted" style={{ marginTop: 3 }}>
                    {s.lastSync ? `synced ${new Date(s.lastSync).toLocaleString()} · ${s.count ?? 0} items` : "never synced"}
                  </div>
                </div>
                <button className="btn small" disabled={busy} onClick={() => void syncSource(s).catch(() => undefined)}>
                  <RefreshCw size={11} /> Sync
                </button>
                <button className="icon-btn" onClick={() => removeSource(s.id)} aria-label="Remove source">
                  <Trash2 size={12} />
                </button>
              </div>
            ))
          )}
        </div>
      </SectionCard>
    </>
  );
}

function DataTab() {
  const { exportData, importData, resetAll, statuses, custom, settings } = useMirana();
  const fileRef = useRef<HTMLInputElement>(null);
  const tracked = Object.keys(statuses).filter((k) => statuses[k] !== "none").length;

  return (
    <>
      <SectionCard title="What is stored" desc="One localStorage record. No cookies, no analytics, no server.">
        <div className="between" style={{ fontSize: 12, padding: "7px 0", borderBottom: "1px solid var(--border)" }}>
          <span className="muted">Settings</span>
          <span>1 profile · {settings.interests.length} interests · {settings.discovery.sources.length} sources</span>
        </div>
        <div className="between" style={{ fontSize: 12, padding: "7px 0", borderBottom: "1px solid var(--border)" }}>
          <span className="muted">Opportunity state</span>
          <span>{tracked} tracked</span>
        </div>
        <div className="between" style={{ fontSize: 12, padding: "7px 0" }}>
          <span className="muted">Custom opportunities</span>
          <span>{custom.length}</span>
        </div>
      </SectionCard>

      <SectionCard title="Backup" desc="Export everything as JSON, or restore a previous export.">
        <div className="flex wrap">
          <button className="btn primary" onClick={exportData}>
            <Download size={13} /> Export data
          </button>
          <button className="btn" onClick={() => fileRef.current?.click()}>
            <Upload size={13} /> Import backup
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            style={{ display: "none" }}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void importData(f);
              e.target.value = "";
            }}
          />
          <button className="btn danger" onClick={() => { if (confirm("Reset MIRANA? Settings, saved items and custom entries will be cleared.")) resetAll(); }}>
            Reset everything
          </button>
        </div>
      </SectionCard>

      <SectionCard title="Privacy" desc="The short version.">
        <ul className="step-list" style={{ paddingLeft: 16 }}>
          <li>Opportunity browsing, saving and ranking never leave this browser.</li>
          <li>Spotify tokens stay in <b>localStorage</b> on this device; only api.spotify.com receives them.</li>
          <li>The Spicetify bridge is <b>localhost only</b>; nothing is proxied through a third party.</li>
          <li>Wallpapers and avatars load from the URL you enter, nothing else.</li>
        </ul>
      </SectionCard>
    </>
  );
}

function AboutTab() {
  return (
    <>
      <SectionCard title="MIRANA" desc="Your personal digital universe — rebuilt as an opportunity hunter.">
        <div className="flex wrap" style={{ gap: 12 }}>
          <span className="tag accent">v1.0.0</span>
          <span className="tag">local-first</span>
          <span className="tag">no telemetry</span>
          <span className="tag">spotify + spicetify</span>
        </div>
        <p className="small muted mt-16" style={{ lineHeight: 1.8, margin: 0 }}>
          Built around one job: finding hackathons, ideathons, datathons and build competitions worth your weekend,
          then keeping your music, theme and desktop in one place.
        </p>
      </SectionCard>
      <SectionCard title="Sources & credits" desc="Where the bundled catalogue points.">
        <ul className="step-list" style={{ paddingLeft: 16 }}>
          <li>MLH, Devpost, Devfolio, Unstop, HackerEarth, Kaggle, ETHGlobal and organiser pages.</li>
          <li>Dates reflect published listings at bundle time; always confirm on the original page.</li>
          <li>Icons by Lucide. Typefaces: Inter, JetBrains Mono, Instrument Serif.</li>
        </ul>
      </SectionCard>
      <SectionCard title="Keyboard" desc="Small things that make it feel like an OS.">
        <div className="code-block">{`Ctrl / ⌘ + K   command palette
Esc            close overlays
↑ ↓ ↵          navigate palette results`}</div>
      </SectionCard>
    </>
  );
}
