import { useEffect, useState } from "react";
import {
  ArrowRight,
  CalendarClock,
  Images,
  Music2,
  Search,
  Settings as SettingsIcon,
  Sparkles,
  Target,
  Orbit,
  Timer,
} from "lucide-react";
import { useMirana } from "../lib/store";
import { OpportunityCard } from "../components/OpportunityCard";
import { PlayerCard } from "../components/PlayerCard";
import { Stat } from "../components/ui";
import { clock, daysUntil, deadlineLabel, greeting, isExpired, matchScore } from "../lib/utils";
import type { Opportunity } from "../lib/types";

export function DesktopPage({
  onNavigate,
  onOpenOpp,
}: {
  onNavigate: (r: string) => void;
  onOpenOpp: (o: Opportunity) => void;
}) {
  const { settings, opportunities, interests, statuses, setStatus } = useMirana();
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const ranked = [...opportunities]
    .filter((o) => !isExpired(o))
    .sort((a, b) => matchScore(b, interests, settings.discovery) - matchScore(a, interests, settings.discovery));

  const upcoming = [...opportunities]
    .filter((o) => {
      const d = daysUntil(o.deadline);
      return d !== null && d >= 0;
    })
    .sort((a, b) => (daysUntil(a.deadline) ?? 99) - (daysUntil(b.deadline) ?? 99))
    .slice(0, 5);

  const important = ranked.slice(0, 3);
  const closingSoon = ranked.filter((o) => {
    const d = daysUntil(o.deadline);
    return d !== null && d >= 0 && d <= 7;
  }).length;

  return (
    <div>
      <section className="hero">
        <div className="hero-top">
          <span>MIRANA · LOCAL DESKTOP</span>
          <span>OPPORTUNITY INTELLIGENCE · {now.toLocaleDateString(undefined, { month: "short", day: "numeric" }).toUpperCase()}</span>
        </div>
        <div className="hero-time">{clock(now)}</div>
        <div className="hero-date">
          {now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
          {" · "}
          {Intl.DateTimeFormat().resolvedOptions().timeZone}
        </div>
        <h2 className="hero-greet">{greeting(now)}, {settings.profile.name}.</h2>
        <p className="hero-line">
          {closingSoon > 0
            ? `${closingSoon} opportunit${closingSoon === 1 ? "y closes" : "ies close"} in the next seven days. Everything below is local and yours.`
            : "Your desktop, not another admin panel. Everything here is local and yours."}
        </p>
        <div className="hero-tiles">
          <button className="hero-tile" onClick={() => onNavigate("hunter")}>
            <Target size={12} /> Opportunities
          </button>
          <button className="hero-tile" onClick={() => onNavigate("universe")}>
            <Orbit size={12} /> Universe
          </button>
          <button className="hero-tile" onClick={() => onNavigate("playing")}>
            <Music2 size={12} /> Music
          </button>
          <button className="hero-tile" onClick={() => onNavigate("focus")}>
            <Timer size={12} /> Focus
          </button>
          <button className="hero-tile" onClick={() => onNavigate("settings")}>
            <Images size={12} /> Wallpaper
          </button>
          <button className="hero-tile" onClick={() => onNavigate("search")}>
            <Search size={12} /> Search
          </button>
          <button className="hero-tile" onClick={() => onNavigate("settings")}>
            <SettingsIcon size={12} /> Settings
          </button>
        </div>
      </section>

      <div className="stat-grid">
        <Stat value={opportunities.filter((o) => !isExpired(o)).length} label="Live opportunities" icon={Target} />
        <Stat value={closingSoon} label="Closing this week" icon={CalendarClock} />
        <Stat value={Object.values(statuses).filter((s) => s === "saved").length} label="Saved" icon={Sparkles} />
        <Stat value={Object.values(statuses).filter((s) => s === "applied").length} label="Applied" icon={ArrowRight} />
      </div>

      <div className="widget-grid">
        <div className="span-7">
          <PlayerCard onConfigure={() => onNavigate("playing")} />
        </div>

        <div className="span-5 panel">
          <div className="panel-head">
            <div>
              <h2 className="section-title">Upcoming deadlines</h2>
              <p className="section-sub">Published dates only</p>
            </div>
            <button className="link-btn" onClick={() => onNavigate("hunter")}>
              All <ArrowRight size={11} />
            </button>
          </div>
          <div className="deadline-list">
            {upcoming.length === 0 ? (
              <div className="small muted">No published deadlines right now.</div>
            ) : (
              upcoming.map((o) => {
                const d = daysUntil(o.deadline);
                return (
                  <div key={o.id} className="deadline-row" onClick={() => onOpenOpp(o)}>
                    <div className="dl-date">
                      <b>{o.deadline ? new Date(`${o.deadline}T12:00:00`).getDate() : "–"}</b>
                      <small>
                        {o.deadline
                          ? new Date(`${o.deadline}T12:00:00`).toLocaleDateString(undefined, { month: "short" })
                          : "TBA"}
                      </small>
                    </div>
                    <div className="dl-main">
                      <b>{o.title}</b>
                      <small>{o.org} · {deadlineLabel(o.deadline)}</small>
                    </div>
                    <div className="dl-score">
                      {matchScore(o, interests, settings.discovery)}%
                      <ArrowRight size={12} />
                    </div>
                    {d !== null && d <= 1 ? <span className="tag accent">Soon</span> : null}
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="span-12" style={{ marginTop: 4 }}>
          <div className="between" style={{ marginBottom: 12 }}>
            <div>
              <h2 className="section-title">Important opportunities</h2>
              <p className="section-sub">Ranked by your stated interests</p>
            </div>
            <button className="link-btn" onClick={() => onNavigate("hunter")}>
              Open Opportunity Hunter <ArrowRight size={11} />
            </button>
          </div>
          <div className="cards">
            {important.map((o) => (
              <OpportunityCard
                key={o.id}
                opp={o}
                interests={interests}
                status={statuses[o.id] ?? "none"}
                comparing={false}
                onOpen={() => onOpenOpp(o)}
                onSave={() => setStatus(o.id, statuses[o.id] === "saved" ? "none" : "saved")}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
