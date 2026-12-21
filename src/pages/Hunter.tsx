import { useMemo, useState } from "react";
import { CheckCircle2, Bookmark, GitCompare, Plus, RefreshCw, SlidersHorizontal, Target, CalendarClock, ArrowRight } from "lucide-react";
import { useMirana } from "../lib/store";
import { OpportunityCard } from "../components/OpportunityCard";
import { CompareModal } from "../components/OpportunityModal";
import { Stat, Empty } from "../components/ui";
import { cn, daysUntil, filterOpportunities, isExpired, matchScore } from "../lib/utils";
import type { Opportunity, SortKey } from "../lib/types";

const FILTERS = [
  "All",
  "Hackathon",
  "Ideathon",
  "Datathon",
  "Techfest",
  "Competition",
  "Pitch",
  "Online",
  "Offline",
  "Hybrid",
  "Closing soon",
  "Saved",
  "Applied",
];

export function HunterPage({
  onOpenOpp,
  onAdd,
  onNavigate,
}: {
  onOpenOpp: (o: Opportunity) => void;
  onAdd: () => void;
  onNavigate: (r: string) => void;
}) {
  const {
    opportunities,
    interests,
    settings,
    statuses,
    setStatus,
    setSort,
    syncSource,
    toast,
  } = useMirana();
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [compare, setCompare] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const only = filter === "Saved" ? "saved" : filter === "Applied" ? "applied" : "all";

  const results = useMemo(() => {
    const list = filterOpportunities(
      opportunities,
      settings.discovery,
      statuses,
      query,
      ["Saved", "Applied"].includes(filter) ? "All" : filter,
      only,
      interests,
    );
    return list;
  }, [opportunities, settings.discovery, statuses, query, filter, only, interests]);

  const compareItems = opportunities.filter((o) => compare.includes(o.id));
  const live = opportunities.filter((o) => !isExpired(o)).length;
  const closing = opportunities.filter((o) => {
    const d = daysUntil(o.deadline);
    return d !== null && d >= 0 && d <= 7;
  }).length;
  const saved = Object.values(statuses).filter((s) => s === "saved").length;
  const applied = Object.values(statuses).filter((s) => s === "applied").length;

  const toggleCompare = (id: string) => {
    setCompare((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length >= 4 ? c : [...c, id]));
  };

  const refresh = async () => {
    const enabled = settings.discovery.sources.filter((s) => s.enabled);
    if (!enabled.length) {
      toast("No remote sources yet — add JSON or RSS feeds in Settings → Discovery", "info");
      return;
    }
    setBusy(true);
    for (const source of enabled) {
      try {
        await syncSource(source);
      } catch {
        /* toast already shown */
      }
    }
    setBusy(false);
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>
            Opportunity Hunter
            <span className="tag accent mono">hackathons first</span>
          </h1>
          <p>Hackathons, ideathons, datathons and build competitions discovered from your sources.</p>
        </div>
        <div className="head-actions">
          <button className="btn" onClick={() => void refresh()} disabled={busy}>
            <RefreshCw size={13} className={busy ? "spin" : ""} />
            {busy ? "Syncing…" : "Refresh discovery"}
          </button>
          <button className="btn" onClick={() => onNavigate("settings")}>
            <SlidersHorizontal size={13} /> Sources
          </button>
          <button className="btn primary" onClick={onAdd}>
            <Plus size={13} /> Add
          </button>
        </div>
      </div>

      <div className="stat-grid">
        <Stat value={live} label="Live opportunities" icon={Target} />
        <Stat value={closing} label="Closing this week" icon={CalendarClock} />
        <Stat value={saved} label="Saved" icon={Bookmark} />
        <Stat value={applied} label="Applied" icon={CheckCircle2} />
      </div>

      <div className="chip-row" style={{ marginBottom: 8 }}>
        {FILTERS.map((f) => (
          <button
            key={f}
            className={cn("chip", filter === f && "active")}
            onClick={() => setFilter(f)}
          >
            {f}
            {f === "Saved" && saved > 0 ? <span className="mono tiny">{saved}</span> : null}
            {f === "Applied" && applied > 0 ? <span className="mono tiny">{applied}</span> : null}
          </button>
        ))}
      </div>

      <div className="toolbar">
        <input
          className="input"
          placeholder="Filter by title, org, tag…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          className="select"
          style={{ width: 160 }}
          value={settings.discovery.sort}
          onChange={(e) => setSort(e.target.value as SortKey)}
        >
          <option value="match">Best match</option>
          <option value="deadline">Closing soonest</option>
          <option value="newest">Newest first</option>
          <option value="alpha">A → Z</option>
        </select>
        <span className="tool-str">
          <span className="accent">{results.length}</span> of {opportunities.length} · {settings.discovery.sources.length} custom sources
        </span>
        <span className="grow" />
        <button
          className={cn("btn", compare.length > 0 && "primary")}
          onClick={() => setCompareOpen(true)}
          disabled={compare.length === 0}
        >
          <GitCompare size={13} /> Compare ({compare.length})
        </button>
      </div>

      {results.length === 0 ? (
        <Empty
          title="Nothing matches those filters"
          action={
            <button
              className="btn"
              onClick={() => {
                setFilter("All");
                setQuery("");
              }}
            >
              Reset filters <ArrowRight size={12} />
            </button>
          }
        >
          Loosen the mode filters, raise the minimum match in Settings → Discovery, or add your own source.
        </Empty>
      ) : (
        <div className="cards">
          {results.map((o) => (
            <OpportunityCard
              key={o.id}
              opp={o}
              interests={interests}
              status={statuses[o.id] ?? "none"}
              score={matchScore(o, interests, settings.discovery)}
              comparing={compare.includes(o.id)}
              onOpen={() => onOpenOpp(o)}
              onSave={() => setStatus(o.id, statuses[o.id] === "saved" ? "none" : "saved")}
              onCompare={() => toggleCompare(o.id)}
            />
          ))}
        </div>
      )}

      <CompareModal items={compareItems} open={compareOpen} onClose={() => setCompareOpen(false)} />
    </div>
  );
}
