# MIRANA — Opportunity Hunter

A local-first desktop-style web app for finding **hackathons, ideathons, datathons, techfests, competitions and pitch events**, with a real Spotify / Spicetify player embedded and a fully customizable look.

Everything is stored in your browser. No backend, no account, no telemetry.

Repository: https://github.com/kairox-holic/mirana

![Stack](https://img.shields.io/badge/stack-React%2018%20%2B%20Vite%20%2B%20TypeScript-6c5ce7)

---

## Quick start

Clone the repository, then install and run:

```bash
git clone https://github.com/kairox-holic/mirana.git
cd mirana
npm install
npm run dev
```

Or download the ZIP from GitHub (Code → Download ZIP), unzip it, then run `npm install` and `npm run dev` inside the folder.

Then open **http://127.0.0.1:5173/**.

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server on `127.0.0.1:5173` with hot reload |
| `npm run build` | Typechecks (`tsc --noEmit`) then builds to `dist/` |
| `npm run preview` | Serves the production build on `127.0.0.1:4173` |
| `npm run desktop` | Builds, then opens the app in an Electron window |
| `npm run dist:win` | Builds `release/MIRANA-Setup-1.0.0.exe` (Windows installer) |

**Requirements:** Node.js 18+ and npm. No API keys are needed to browse opportunities — the bundled catalogue works offline out of the box.

---

## Desktop app (.exe)

The desktop build is a real Windows app: no dev server, no localhost, no open ports. `electron/main.cjs` serves the built `dist/` folder over a private `mirana://` scheme inside the app, so the UI loads straight from disk.

```bash
npm install
npm run dist:win
```

Outputs:

| Path | What it is |
| --- | --- |
| `release/MIRANA-Setup-1.0.0.exe` | One-file installer — adds a Start Menu and desktop shortcut |
| `release/win-unpacked/MIRANA.exe` | The app itself, runnable without installing |

Run `npm run desktop` to launch the same window straight from source while developing.

**Spotify in the desktop build:** the OAuth redirect defaults to `http://127.0.0.1:8888/callback`. Add that exact value to your Spotify app, then anything the browser would have sent to that address is intercepted inside the MIRANA window — nothing is ever listening on the port.

**Windows Smart App Control:** the packaged app is unsigned, so Windows 11 with Smart App Control set to *On* blocks it with *“An Application Control policy has blocked this file.”* There is no per-app exception, and a self-signed certificate does not help — Smart App Control only accepts certificates from a certificate authority in Microsoft's Trusted Root Program (or Microsoft Artifact Signing). The realistic route on your own laptop is to set Smart App Control to *Off* in *Windows Security → App & browser control → Smart App Control settings*. That removes the check for every app, not only MIRANA; Defender and SmartScreen keep running. On current Windows 11 it can be set back to *On* from the same screen, but *Evaluation* mode cannot come back without resetting Windows. The `npm run dev` browser version is unaffected.

---

## What's inside

| Page | Purpose |
| --- | --- |
| **Desktop** | Clock, greeting, live stats, now-playing widget, next deadlines, top-ranked opportunities |
| **Dashboard** | Daily briefing, closest deadlines, caffeine/wake-lock control, catalogue coverage |
| **Focus** | Study timer (focus rounds, short and long breaks, daily goal) with an activity portfolio: total study time, sessions, peak day, streaks and a year of study squares |
| **Opportunity Hunter** | The main feed — search, type/mode/status filters, sorting, compare up to 4 events, source refresh |
| **My Universe** | Saved, applied, hidden and custom entries, plus collections by type |
| **Now Playing** | Provider selection, Spotify OAuth, Spicetify bridge config, full player |
| **Search** | Full-text search across titles, organisers, tags and descriptions |
| **Settings** | Profile, interests, appearance, wallpapers, music, discovery, data & privacy, about |

Keyboard: `Ctrl`/`⌘` + `K` opens the command palette, `Ctrl` + `+` / `-` zooms the interface text (`Ctrl` + `0` resets it), `↑`/`↓` + `Enter` navigates it, `Esc` closes overlays.

---

## Connecting Spotify

Playback **control** requires a free Spotify Developer app and a Spotify **Premium** account. Reading what's playing works on any account.

1. Open <https://developer.spotify.com/dashboard> and create an app.
2. Add the exact **Redirect URI**. The app derives it as `origin + pathname`, which for the dev server is:

   ```
   http://127.0.0.1:5173/
   ```

   The trailing slash matters — Spotify requires an exact match. You can copy the value from **Now Playing → Connect Spotify** or **Settings → Music + Spotify**. In the desktop app the Redirect URI is `http://127.0.0.1:8888/callback`.
3. Paste the **Client ID** into **Settings → Music + Spotify** (or the field on **Now Playing**). A Client ID has 32 letters and numbers. A Spotify **Soloist** key that starts with `spak_` is not a Client ID and Spotify rejects it; MIRANA warns about this before it opens the login page.
4. Pick *Spotify Web API* as the playback source, then press **Connect Spotify** and approve the scopes.

In the desktop app the Spotify login page opens inside the MIRANA window. Press `Esc` (or `Alt` + `←`) there to cancel the login and come back.

Only a public Client ID is used. The app implements OAuth **PKCE**, so no client secret is stored anywhere. Access and refresh tokens live in `localStorage` on this device and are sent only to `api.spotify.com`.

Scopes requested: `user-read-playback-state user-modify-playback-state user-read-currently-playing user-read-email playlist-read-private`.

> Spotify only exposes an active playback session while Spotify is open on some device. If nothing is playing, the widget says so instead of showing stale data.

---

## Connecting Spicetify (Spotify desktop)

Spotify's desktop client cannot be polled from a browser, so a local Spicetify bridge is used.

1. Install [Spicetify](https://spicetify.app/docs/getting-started) and apply the Marketplace.
2. Add a bridge extension that exposes player state — e.g. **spicetify-connect-api**, **spicetify-websocket**, or **spotify-playback-api**.
3. Point it at a local port. The app defaults to a WebSocket bridge:

   ```
   ws://127.0.0.1:9090
   ```

   HTTP bridges (for example `http://127.0.0.1:8443`) are also supported; the app probes `/state`, `/player`, `/now-playing` and the base URL.
4. In **Settings → Music + Spotify**, set the playback source to *Spicetify bridge*, paste the URL (and an optional token), then press **Test bridge**.

Both common snapshot shapes are normalised, so a bridge returning either of these works:

```json
{ "item": { "name": "Song", "artists": [{ "name": "Artist" }],
            "album": { "images": [{ "url": "https://…" }] }, "duration_ms": 169000 },
  "isPlaying": true, "progress": 72000 }
```

```json
{ "title": "Song", "artist": "Artist", "isPlaying": false,
  "progress_ms": 12000, "duration_ms": 169000 }
```

A **Local demo deck** provider is included so the player UI works with no account at all.

---

## Making it yours

The app is customizable from **Settings**:

- **Appearance** — 6 themes (Midnight, Monochrome, Anime, Cyberpunk, Solar, Paper), accent override with a colour picker, font (Inter / JetBrains Mono / Instrument Serif), font scale, density, corner radius, glow, glass blur, pixel texture, sidebar on/off.
- **Wallpapers** — 4 bundled wallpapers, any custom image URL, and a dim slider. (The 4 bundled wallpaper images are not committed to this repository; add them to `public/wallpapers/` locally if you want that feature.)
- **Interests** — 16 tags that drive the match score and feed ranking.
- **Discovery** — allowed types and modes, minimum match, hide-expired toggle, default sort.
- **Custom sources** — add any JSON endpoint or RSS feed that lists opportunities. Remote sources must allow CORS from the app's origin.
- **Data & privacy** — export a full JSON backup, import one back, or reset everything.

You can also add opportunities by hand (**Add opportunity**, in the sidebar and top bar), including a custom cover image URL.

---

## How matching works

`matchScore` in `src/lib/utils.ts` is deterministic: a base score, plus weight for each interest tag that overlaps the opportunity, a bonus for featured entries and for deadlines inside 7 days, and a small stable per-item jitter. The same score drives the ring on every card, the ranking, and the minimum-match filter in Settings.

The bundled catalogue (`src/lib/data.ts`) contains 30 curated real-organiser listings (MLH, Devpost, Devfolio, Unstop, HackerEarth, Kaggle, ETHGlobal and others) with dates set for late 2026 into early 2027. Dates reflect published listings at bundle time — always confirm on the organiser page.

---

## Project structure

```
index.html
src/
  main.tsx                 # React root + provider
  App.tsx                  # hash router, overlays, toasts
  styles.css               # whole design system (CSS variables per theme)
  components/
    Shell.tsx              # sidebar + top bar
    OpportunityCard.tsx    # feed card
    OpportunityModal.tsx   # detail, add, compare modals
    PlayerCard.tsx         # now-playing widget + transport
    CommandPalette.tsx     # Ctrl/⌘+K palette
    ui.tsx                 # Toggle, Stat, MatchRing, Tag, Modal, Field…
  pages/
    Desktop.tsx  Dashboard.tsx  Hunter.tsx  Universe.tsx
    NowPlaying.tsx  SearchPage.tsx  Settings.tsx
  lib/
    types.ts               # domain types and constants
    data.ts                # bundled opportunity catalogue
    utils.ts               # scoring, filtering, date helpers
    store.tsx              # state, persistence, player polling, sources
    theme.ts               # theme tokens + appearance application
    spotify.ts             # OAuth PKCE, token refresh, Web API calls
    spicetify.ts           # local bridge (WebSocket + HTTP)
public/wallpapers/         # bundled wallpaper art (4 images not committed; add locally)
```

Routing is hash-based (`#/desktop`, `#/settings/music`, …) so the static build works from any host without server rewrites.

---

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| Spotify login returns `INVALID_CLIENT: Invalid redirect URI` | The dashboard URI must match exactly, including the trailing slash and the port. |
| Spotify controls do nothing | Playback control needs Premium and an active device; open Spotify and start a track once. |
| Spicetify bridge unreachable | Check the bridge is running and the URL/port match; try `http://` instead of `ws://` (or vice versa). A WebSocket connected but silent means the bridge never sent a state snapshot. |
| Custom source sync fails | Almost always CORS or a non-JSON response. The `fetch` error text is shown in the toast. |
| Everything looks reset | State lives in `localStorage` under `mirana.state.v1`; clearing site data removes it. Use **Settings → Data & privacy → Export** first. |
| Feed is empty | Check **Settings → Discovery**: allowed types/modes and *minimum match* can filter everything out. |

---

## Privacy

Opportunity browsing, ranking, saves and settings never leave the browser. The only outbound requests are the ones you configure: Spotify's API, your Spicetify bridge on localhost, custom source URLs, and any image URL you paste into a cover, avatar or wallpaper field.

Icons by [Lucide](https://lucide.dev). Typefaces: Inter, JetBrains Mono, Instrument Serif.
