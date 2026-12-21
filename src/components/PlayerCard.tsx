import { useState } from "react";
import { Disc3, Pause, Play, Radio, Settings2, SkipBack, SkipForward, WifiOff } from "lucide-react";
import { useMirana } from "../lib/store";
import { cn, mmss } from "../lib/utils";
import { loadSession } from "../lib/spotify";

export function PlayerCard({
  compact,
  onConfigure,
}: {
  compact?: boolean;
  onConfigure?: () => void;
}) {
  const { player, settings, controlPlayer, seekLocal, playerError, connectSpotify, refreshPlayer } = useMirana();
  const [dragging, setDragging] = useState(false);
  const provider = settings.music.provider;
  const spotifyReady = provider === "spotify" ? Boolean(loadSession() && settings.music.clientId) : true;
  const pct = player.durationMs ? Math.min(100, (player.progressMs / player.durationMs) * 100) : 0;

  const onSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!player.durationMs) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const ms = Math.round(ratio * player.durationMs);
    if (provider === "local") seekLocal(ms);
    else if (provider === "spotify") void controlPlayer("seek", ms);
    setDragging(false);
  };

  const transport = (
    <div className="transport">
      <button className="skip" onClick={() => void controlPlayer("previous")} aria-label="Previous">
        <SkipBack size={13} fill="currentColor" />
      </button>
      <button className="play" onClick={() => void controlPlayer("playpause")} aria-label="Play or pause">
        {player.isPlaying ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" style={{ marginLeft: 2 }} />}
      </button>
      <button className="skip" onClick={() => void controlPlayer("next")} aria-label="Next">
        <SkipForward size={13} fill="currentColor" />
      </button>
      <span className="np-badge">
        <Radio size={10} />
        {provider === "spicetify" ? "SPICETIFY" : provider === "spotify" ? "SPOTIFY" : "LOCAL"}
      </span>
    </div>
  );

  return (
    <div className={cn("panel", compact && "compact-player")} style={compact ? { padding: "14px 16px" } : undefined}>
      <div className="panel-head" style={{ marginBottom: compact ? 10 : 14 }}>
        <div>
          <h2 className="section-title">Now playing</h2>
          <p className="section-sub">
            {provider === "local" ? "Local demo deck — pick a real provider in Music" : player.device ? `On ${player.device}` : "Live from your player"}
          </p>
        </div>
        {onConfigure ? (
          <button className="link-btn" onClick={onConfigure}>
            <Settings2 size={12} />
            Music
          </button>
        ) : null}
      </div>

      <div className={cn("player-panel", compact && "compact")}>
        <div className={cn("vinyl-wrap", settings.music.vinyl && player.isPlaying && "spinning")}>
          {player.artwork ? (
            <div className="art" style={{ backgroundImage: `url("${player.artwork}")` }} />
          ) : (
            <span className="vinyl-fallback">
              <Disc3 size={44} strokeWidth={1} />
            </span>
          )}
        </div>

        <div className="player-meta" style={{ minWidth: 0 }}>
          <div className="eyebrow">{player.isPlaying ? "Playback · live" : "Playback · paused"}</div>
          <div className="np-title" title={player.title}>
            {player.title}
          </div>
          <div className="np-artist">{player.artist}</div>
          {player.album ? <div className="np-album">{player.album}</div> : null}

          <div
            className="progress"
            onClick={onSeek}
            onMouseDown={() => setDragging(true)}
            onMouseUp={() => setDragging(false)}
            role="slider"
            aria-label="Seek"
            aria-valuenow={Math.round(pct)}
            aria-valuemin={0}
            aria-valuemax={100}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") void controlPlayer("seek", player.progressMs + 10_000);
              if (e.key === "ArrowLeft") void controlPlayer("seek", player.progressMs - 10_000);
            }}
          >
            <div style={{ width: `${dragging ? pct : pct}%` }} />
          </div>
          <div className="time-row">
            <span>{mmss(player.progressMs)}</span>
            <span>{mmss(player.durationMs)}</span>
          </div>

          {!spotifyReady ? (
            <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 8 }}>
              <div className="small muted" style={{ lineHeight: 1.6 }}>
                Add a Spotify Client ID and connect, or switch to the Spicetify bridge for your desktop client.
              </div>
              <div className="flex wrap">
                <button className="btn primary small" onClick={() => void connectSpotify()}>
                  Connect Spotify
                </button>
                {onConfigure ? (
                  <button className="btn small" onClick={onConfigure}>
                    Music settings
                  </button>
                ) : null}
              </div>
            </div>
          ) : (
            transport
          )}

          {playerError ? (
            <div className="flex wrap" style={{ marginTop: 12, color: "var(--danger)", fontSize: 10.5, lineHeight: 1.5 }}>
              <WifiOff size={12} style={{ flex: "none" }} />
              <span style={{ flex: 1 }}>{playerError}</span>
              <button className="link-btn" onClick={() => void refreshPlayer()}>
                Retry
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {compact ? null : (
        <div className="artist-links">
          <a
            className="btn small"
            href={`https://open.spotify.com/search/${encodeURIComponent(player.artist || "music")}`}
            target="_blank"
            rel="noreferrer"
          >
            <Disc3 size={12} />
            Find this artist on Spotify
          </a>
          {onConfigure ? (
            <button className="btn small ghost" onClick={onConfigure}>
              Player settings
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}
