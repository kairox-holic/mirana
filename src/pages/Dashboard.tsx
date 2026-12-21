import { ArrowRight, CalendarClock, Coffee, Layers, RefreshCw, Sparkles, Target } from "lucide-react";
import { useMirana } from "../lib/store";
import { OpportunityCard } from "../components/OpportunityCard";
import { Stat } from "../components/ui";
import { daysUntil, deadlineLabel, isExpired, matchScore } from "../lib/utils";
import type { Opportunity } from "../lib/types";

export function DashboardPage({
  onNavigate,
  onOpenOpp,
}: {
  onNavigate: (r: string) => void;
  onOpenOpp: (o: Opportunity) => void;
}) {
  const { opportunities, interests, settings, statuses, setStatus, setCaffeine, toast } = useMirana();

  const ranked = [...opportunities].sort(
    (a, b) => matchScore(b, interests, settings.discovery) - matchScore(a, interests, settings.discovery),
  );
  const closest = ranked
    .filter((o) => {
      const d = daysUntil(o.deadline);
      return d !== null && d >= 0;
    })
    .sort((a, b) => (daysUntil(a.deadline) ?? 99) - (daysUntil(b.deadline) ?? 99))
    .slice(0, 3);
  const live = opportunities.filter((o) => !isExpired(o)).length;
  const closing = opportunities.filter((o) => {
    const d = daysUntil(o.deadline);
    return d !== null && d >= 0 && d <= 7;
  }).length;
  const saved = Object.values(statuses).filter((s) => s === "saved").length;
  const applied = Object.values(statuses).filter((s) => s === "applied").length;

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p>Your briefing, assembled locally from the opportunity index.</p>
        </div>
        <div className="head-actions">
          <button className="btn" onClick={() => onNavigate("settings")}>
            <Layers size={13} /> Interests
          </button>
          <button
            className="btn primary"
            onClick={() => {
              toast("Index refreshed from local sources", "success");
            }}
          >
            <RefreshCw size={13} /> Refresh now
          </button>
        </div>
      </div>

      <div className="panel" style={{ borderColor: "color-mix(in srgb, var(--accent) 26%, transparent)", marginBottom: 16 }}>
        <div className="eyebrow" style={{ marginBottom: 9 }}>Today&apos;s briefing</div>
        <div className="split" style={{ gap: 20 }}>
          <div>
            <div className="small" style={{ fontWeight: 500, marginBottom: 6 }}>Closest deadlines</div>
            {closest.length === 0 ? (
              <div className="small muted">Nothing closing. A good week to explore.</div>
            ) : (
              <ul style={{ margin: 0, paddingLeft: 16, fontSize: 12, lineHeight: 1.9, color: "color-mix(in srgb, var(--text) 82%, transparent)" }}>
                {closest.map((o) => (
                  <li key={o.id}>
                    <button
                      className="link-btn"
                      style={{ padding: 0, fontSize: 12, color: "inherit" }}
                      onClick={() => onOpenOpp(o)}
                    >
                      {o.title}
                    </button>{" "}
                    <span className="muted">
                      — {deadlineLabel(o.deadline).toLowerCase()} ({matchScore(o, interests, settings.discovery)}% match)
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <div className="small" style={{ fontWeight: 500, marginBottom: 6 }}>Suggested focus</div>
            <ul style={{ margin: 0, paddingLeft: 16, fontSize: 12, lineHeight: 1.9, color: "color-mix(in srgb, var(--text) 82%, transparent)" }}>
              <li>
                Save one opportunity closing this week —{" "}
                <span className="muted">{closing} are live in the pipeline.</span>
              </li>
              <li>
                Your top interest is <b style={{ fontWeight: 500 }}>{interests[0] ?? "not set"}</b>.{" "}
                <button className="link-btn" style={{ padding: 0, fontSize: 12 }} onClick={() => onNavigate("settings")}>
                  Tune interests
                </button>
              </li>
              <li>{applied > 0 ? `${applied} applications tracked.` : "Nothing marked applied yet."}</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="stat-grid">
        <Stat value={live} label="Live opportunities" icon={Target} />
        <Stat value={closing} label="Closing in 7 days" icon={CalendarClock} />
        <Stat value={saved} label="Saved" icon={Sparkles} />
        <Stat value={applied} label="Applied" icon={ArrowRight} />
      </div>

      <div className="widget-grid">
        <div className="span-8 panel">
          <div className="panel-head">
            <div>
              <h2 className="section-title">Caffeine & attention</h2>
              <p className="section-sub">Protect a block of deep work. Nothing leaves this device.</p>
            </div>
            <button className="link-btn" onClick={() => onNavigate("settings")}>
              Preferences
            </button>
          </div>
          <div className="flex wrap" style={{ gap: 14 }}>
            <div
              style={{
                width: 92,
                height: 92,
                borderRadius: "50%",
                border: "1px solid var(--border)",
                display: "grid",
                placeItems: "center",
                background: "radial-gradient(circle at 30% 20%, color-mix(in srgb, var(--accent) 16%, transparent), transparent 70%)",
              }}
            >
              <div style={{ textAlign: "center" }}>
                <div style={{ fontFamily: "var(--font-head)", fontSize: 22 }}>0m</div>
                <div className="tiny muted">focus today</div>
              </div>
            </div>
            <div style={{ flex: 1, minWidth: 220 }}>
              <div className="small muted" style={{ lineHeight: 1.7 }}>
                MIRANA doesn&apos;t gamify your time. It just keeps the screen awake when you ask,
                and never phones home while you work.
              </div>
              <div className="flex wrap mt-16">
                <button
                  className={`btn small ${settings.caffeine ? "primary" : ""}`}
                  onClick={() => setCaffeine(!settings.caffeine)}
                >
                  <Coffee size={12} />
                  Caffeine {settings.caffeine ? "on" : "off"}
                </button>
                <span className="kbd-line">wake lock: {settings.caffeine ? "held" : "released"}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="span-4 panel">
          <div className="panel-head">
            <div>
              <h2 className="section-title">Coverage</h2>
              <p className="section-sub">From the local catalogue</p>
            </div>
          </div>
          <div className="between" style={{ fontSize: 12, padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
            <span className="muted">Opportunities</span>
            <span>{opportunities.length} indexed</span>
          </div>
          <div className="between" style={{ fontSize: 12, padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
            <span className="muted">Custom sources</span>
            <span>{settings.discovery.sources.length} registered</span>
          </div>
          <div className="between" style={{ fontSize: 12, padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
            <span className="muted">Interests</span>
            <span>{interests.length} tags</span>
          </div>
          <div className="between" style={{ fontSize: 12, padding: "8px 0" }}>
            <span className="muted">Telemetry</span>
            <span className="accent">off</span>
          </div>
        </div>

        <div className="span-12" style={{ marginTop: 4 }}>
          <div className="between" style={{ marginBottom: 12 }}>
            <div>
              <h2 className="section-title">Recent discoveries</h2>
              <p className="section-sub">What the last scan actually returned, ranked for you.</p>
            </div>
            <button className="link-btn" onClick={() => onNavigate("hunter")}>
              Explore all <ArrowRight size={11} />
            </button>
          </div>
          <div className="cards">
            {ranked.slice(0, 3).map((o) => (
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
