import { useState } from "react";
import { Check, Clipboard, Disc3, ExternalLink, Music2, Plug, Radio, RefreshCw, Settings2, Unplug } from "lucide-react";
import { PlayerCard } from "../components/PlayerCard";
import { Field } from "../components/ui";
import { useMirana } from "../lib/store";
import { defaultRedirectUri, loadSession, validateClientId } from "../lib/spotify";
import { cn } from "../lib/utils";

export function NowPlayingPage({ onOpenSettings }: { onOpenSettings: () => void }) {
  const {
    settings,
    patchMusic,
    connectSpotify,
    disconnectSpotify,
    refreshPlayer,
    playerError,
    player,
    busy,
    toast,
  } = useMirana();
  const [copied, setCopied] = useState(false);
  const redirect = settings.music.redirectUri || defaultRedirectUri();
  const spotifySession = loadSession();
  const provider = settings.music.provider;
  const clientProblem = settings.music.clientId.trim() ? validateClientId(settings.music.clientId) : null;

  const copyRedirect = async () => {
    try {
      await navigator.clipboard.writeText(redirect);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast("Clipboard blocked — select and copy manually", "error");
    }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Now Playing</h1>
          <p>Your music, without leaving your universe. Spotify Web API or a local Spicetify bridge.</p>
        </div>
        <div className="head-actions">
          <button className="btn" onClick={() => void refreshPlayer()}>
            <RefreshCw size={13} /> Refresh
          </button>
          <button className="btn" onClick={onOpenSettings}>
            <Settings2 size={13} /> Music settings
          </button>
        </div>
      </div>

      <div className="widget-grid">
        <div className="span-8">
          <PlayerCard />
        </div>

        <div className="span-4 panel">
          <div className="panel-head">
            <div>
              <h2 className="section-title">Provider</h2>
              <p className="section-sub">Where playback state comes from</p>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
            {(
              [
                { id: "spotify", label: "Spotify Web API", sub: "OAuth PKCE · works in any browser", icon: Radio },
                { id: "spicetify", label: "Spicetify bridge", sub: "Desktop client · local socket", icon: DiskIcon },
                { id: "local", label: "Local demo deck", sub: "Offline preview, no account", icon: Music2 },
              ] as const
            ).map((p) => {
              const Icon = p.icon;
              return (
                <button
                  key={p.id}
                  className={cn("chip", provider === p.id && "active")}
                  style={{ justifyContent: "flex-start", gap: 10, padding: "10px 11px", borderRadius: 9 }}
                  onClick={() => patchMusic({ provider: p.id })}
                >
                  <Icon size={13} />
                  <span style={{ textAlign: "left" }}>
                    <span style={{ display: "block", fontSize: 12 }}>{p.label}</span>
                    <span className="tiny muted">{p.sub}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-16" style={{ borderTop: "1px solid var(--border)", paddingTop: 12 }}>
            <div className="flex between" style={{ fontSize: 11 }}>
              <span className="muted">State</span>
              <span className={player.connected ? "accent" : "muted"}>
                {player.connected ? "connected" : "idle"}
              </span>
            </div>
            <div className="flex between" style={{ fontSize: 11, marginTop: 6 }}>
              <span className="muted">Device</span>
              <span>{player.device ?? "—"}</span>
            </div>
            <div className="flex between" style={{ fontSize: 11, marginTop: 6 }}>
              <span className="muted">Polling</span>
              <span>every {settings.music.pollSeconds}s</span>
            </div>
          </div>
        </div>

        <div className="span-6 panel">
          <div className="panel-head">
            <div>
              <h2 className="section-title">Connect Spotify</h2>
              <p className="section-sub">Playback control needs a Client ID you own</p>
            </div>
            {spotifySession ? <span className="tag accent"><Check size={10} /> linked</span> : null}
          </div>
          <Field
            label="Client ID"
            hint="Create an app at developer.spotify.com/dashboard, then paste its Client ID (32 letters and numbers). A Soloist key that starts with spak_ will not work here. No client secret is used or stored."
          >
            <input
              className="input"
              value={settings.music.clientId}
              onChange={(e) => patchMusic({ clientId: e.target.value })}
              placeholder="32 letters and numbers, e.g. 8f1c2a…"
              spellCheck={false}
            />
          </Field>
          {clientProblem ? (
            <div className="small" style={{ color: "var(--danger)", lineHeight: 1.55, marginTop: -8, marginBottom: 14 }}>
              {clientProblem}
            </div>
          ) : null}
          <Field
            label="Redirect URI (add this exact value in the Spotify dashboard)"
            hint="Spotify requires an exact match. In the desktop app the login page opens inside the MIRANA window — press Esc there to come back."
          >
            <div className="flex" style={{ gap: 6 }}>
              <input className="input mono" style={{ fontSize: 10.5 }} value={redirect} readOnly />
              <button className="icon-btn" onClick={() => void copyRedirect()} aria-label="Copy redirect URI">
                {copied ? <Check size={13} /> : <Clipboard size={13} />}
              </button>
            </div>
          </Field>
          <div className="flex wrap">
            {spotifySession ? (
              <>
                <button className="btn primary" onClick={() => void connectSpotify()}>
                  <Plug size={13} /> Re-authorise
                </button>
                <button className="btn danger" onClick={disconnectSpotify}>
                  <Unplug size={13} /> Disconnect
                </button>
              </>
            ) : (
              <button className="btn primary" onClick={() => void connectSpotify()} disabled={busy}>
                <Plug size={13} /> {busy ? "Waiting for Spotify…" : "Connect Spotify"}
              </button>
            )}
            <a
              className="btn ghost"
              href="https://developer.spotify.com/dashboard"
              target="_blank"
              rel="noreferrer"
            >
              <ExternalLink size={12} /> Spotify dashboard
            </a>
          </div>
          {playerError && provider === "spotify" ? (
            <div className="small mt-16" style={{ color: "var(--danger)", lineHeight: 1.6 }}>{playerError}</div>
          ) : null}
        </div>

        <div className="span-6 panel">
          <div className="panel-head">
            <div>
              <h2 className="section-title">Connect Spicetify</h2>
              <p className="section-sub">For the Spotify desktop client, via a local bridge</p>
            </div>
            <span className="tag">localhost</span>
          </div>
          <Field
            label="Bridge URL"
            hint="WebSocket (ws://127.0.0.1:9090) works with spicetify-connect-api and spicetify-websocket. HTTP bridges such as http://127.0.0.1:8443 are also supported."
          >
            <input
              className="input mono"
              style={{ fontSize: 11 }}
              value={settings.music.bridgeUrl}
              onChange={(e) => patchMusic({ bridgeUrl: e.target.value })}
              placeholder="ws://127.0.0.1:9090"
              spellCheck={false}
            />
          </Field>
          <Field label="Bridge token (optional)">
            <input
              className="input mono"
              style={{ fontSize: 11 }}
              value={settings.music.bridgeToken}
              onChange={(e) => patchMusic({ bridgeToken: e.target.value })}
              placeholder="api key, if your bridge requires one"
              spellCheck={false}
            />
          </Field>
          <ol className="step-list">
            <li>Install Spicetify and apply the Marketplace.</li>
            <li>Add a bridge extension (Connect API, spicetify-websocket, or spotify-playback-api).</li>
            <li>Set its server URL to match the field above, then press refresh.</li>
          </ol>
          <div className="flex wrap mt-16">
            <button className="btn" onClick={() => void refreshPlayer()}>
              <RefreshCw size={12} /> Test bridge
            </button>
            <a className="btn ghost" href="https://spicetify.app/docs/development/extensions" target="_blank" rel="noreferrer">
              <ExternalLink size={12} /> Spicetify docs
            </a>
          </div>
          {playerError && provider === "spicetify" ? (
            <div className="small mt-16" style={{ color: "var(--danger)", lineHeight: 1.6 }}>{playerError}</div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function DiskIcon(props: { size?: number }) {
  return <Disc3 size={props.size} strokeWidth={1.7} />;
}
