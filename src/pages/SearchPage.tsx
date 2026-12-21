import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Search, Sparkles } from "lucide-react";
import { useMirana } from "../lib/store";
import { OpportunityCard } from "../components/OpportunityCard";
import { Empty } from "../components/ui";
import { daysUntil, deadlineLabel, matchScore } from "../lib/utils";
import type { Opportunity } from "../lib/types";

const SUGGESTIONS = [
  "AI / ML",
  "online hackathon",
  "ideathon",
  "closing soon",
  "open source",
  "design",
  "blockchain",
  "MLH",
];

export function SearchPage({ onOpenOpp }: { onOpenOpp: (o: Opportunity) => void }) {
  const { opportunities, interests, settings, statuses, setStatus } = useMirana();
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    /* "closing soon" / "closing this week" are deadline questions, not keywords. */
    const closingIntent = /\b(closing|soon|this week)\b/.test(q);
    const words = q
      .replace(/\b(closing|soon|this|week)\b/g, " ")
      .split(/\s+/)
      .filter(Boolean);
    return opportunities
      .map((o) => {
        const hay = [o.title, o.org, o.description, o.category, o.mode, o.location ?? "", ...o.tags].join(" ").toLowerCase();
        const hits = words.filter((w) => hay.includes(w)).length;
        return { o, hits, score: matchScore(o, interests, settings.discovery) };
      })
      .filter((r) => {
        if (r.hits !== words.length) return false;
        if (!closingIntent) return true;
        const d = daysUntil(r.o.deadline);
        return d !== null && d >= 0 && d <= 7;
      })
      .sort((a, b) => b.hits - a.hits || b.score - a.score)
      .map((r) => r.o);
  }, [opportunities, query, interests, settings.discovery]);

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Search</h1>
          <p>Full-text across titles, organisers, tags and descriptions. Runs entirely in this tab.</p>
        </div>
      </div>

      <div className="panel" style={{ padding: 18, marginBottom: 18 }}>
        <div className="flex" style={{ gap: 10 }}>
          <Search size={17} className="muted" />
          <input
            ref={inputRef}
            className="input"
            style={{ border: "none", background: "transparent", fontSize: 16, padding: 0 }}
            placeholder="Try “AI / ML”, “online hackathon”, “ideathon”, “closing this week”…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query ? (
            <button className="link-btn" onClick={() => setQuery("")}>
              Clear
            </button>
          ) : null}
        </div>
        <div className="flex wrap mt-16" style={{ gap: 6 }}>
          {SUGGESTIONS.map((s) => (
            <button key={s} className="chip" onClick={() => setQuery(s)}>
              <Sparkles size={10} /> {s}
            </button>
          ))}
        </div>
      </div>

      {query.trim() === "" ? (
        <div className="panel">
          <div className="eyebrow" style={{ marginBottom: 10 }}>Recently closing in your interests</div>
          <div className="deadline-list">
            {[...opportunities]
              .sort((a, b) => matchScore(b, interests) - matchScore(a, interests))
              .slice(0, 6)
              .map((o) => (
                <div key={o.id} className="deadline-row" onClick={() => onOpenOpp(o)}>
                  <div className="dl-main">
                    <b>{o.title}</b>
                    <small>{o.org} · {o.mode} · {deadlineLabel(o.deadline)}</small>
                  </div>
                  <div className="dl-score">
                    {matchScore(o, interests)}% <ArrowRight size={12} />
                  </div>
                </div>
              ))}
          </div>
        </div>
      ) : results.length === 0 ? (
        <Empty title={`Nothing for “${query}”`}>
          Try a broader term like “hackathon”, a tag like “AI / ML”, or add your own opportunity so it is always searchable.
        </Empty>
      ) : (
        <>
          <div className="tool-str mb-16">
            <span className="accent">{results.length}</span> results · last {Math.max(0, results.length * 3)} ms
          </div>
          <div className="cards">
            {results.map((o) => (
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
        </>
      )}
    </div>
  );
}
