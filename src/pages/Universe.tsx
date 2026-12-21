import { useMemo, useState } from "react";
import { ArrowRight, Bookmark, CheckCircle2, EyeOff, Plus, Trash2 } from "lucide-react";
import { useMirana } from "../lib/store";
import { OpportunityCard } from "../components/OpportunityCard";
import { Empty, Stat } from "../components/ui";
import { cn, deadlineLabel, matchScore } from "../lib/utils";
import type { Opportunity } from "../lib/types";

const TABS = ["Saved", "Applied", "Hidden", "Custom"] as const;

export function UniversePage({
  onOpenOpp,
  onAdd,
}: {
  onOpenOpp: (o: Opportunity) => void;
  onAdd: () => void;
}) {
  const { opportunities, statuses, setStatus, interests, settings, custom, removeCustom } = useMirana();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Saved");

  const list = useMemo(() => {
    if (tab === "Custom") return custom;
    const wanted = tab === "Saved" ? "saved" : tab === "Applied" ? "applied" : "hidden";
    return opportunities.filter((o) => (statuses[o.id] ?? "none") === wanted);
  }, [tab, custom, opportunities, statuses]);

  const saved = Object.values(statuses).filter((s) => s === "saved").length;
  const applied = Object.values(statuses).filter((s) => s === "applied").length;
  const hidden = Object.values(statuses).filter((s) => s === "hidden").length;

  const collections = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of opportunities.filter((x) => (statuses[x.id] ?? "none") !== "none")) {
      map.set(o.category, (map.get(o.category) ?? 0) + 1);
    }
    return [...map.entries()];
  }, [opportunities, statuses]);

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>My Universe</h1>
          <p>Everything you saved, applied to, hid or added yourself. Stored in this browser only.</p>
        </div>
        <div className="head-actions">
          <button className="btn primary" onClick={onAdd}>
            <Plus size={13} /> Add opportunity
          </button>
        </div>
      </div>

      <div className="stat-grid">
        <Stat value={saved} label="Saved" icon={Bookmark} />
        <Stat value={applied} label="Applied" icon={CheckCircle2} />
        <Stat value={hidden} label="Hidden" icon={EyeOff} />
        <Stat value={custom.length} label="Custom entries" icon={Plus} />
      </div>

      <div className="widget-grid" style={{ marginBottom: 16 }}>
        <div className="span-8 panel">
          <div className="panel-head">
            <div>
              <h2 className="section-title">Collections</h2>
              <p className="section-sub">By type, across everything you have touched</p>
            </div>
          </div>
          {collections.length === 0 ? (
            <div className="small muted">Nothing collected yet.</div>
          ) : (
            <div className="flex wrap">
              {collections.map(([name, count]) => (
                <span key={name} className="chip active">
                  {name}
                  <span className="mono tiny">{count}</span>
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="span-4 panel">
          <div className="panel-head">
            <div>
              <h2 className="section-title">Signals</h2>
              <p className="section-sub">Personalisation</p>
            </div>
          </div>
          <div className="between" style={{ fontSize: 12, padding: "6px 0" }}>
            <span className="muted">Interests</span>
            <span>{interests.length} tags</span>
          </div>
          <div className="between" style={{ fontSize: 12, padding: "6px 0" }}>
            <span className="muted">Sort order</span>
            <span className="accent">{settings.discovery.sort}</span>
          </div>
          <div className="between" style={{ fontSize: 12, padding: "6px 0" }}>
            <span className="muted">Min match</span>
            <span>{settings.discovery.minMatch}%</span>
          </div>
        </div>
      </div>

      <div className="chip-row">
        {TABS.map((t) => (
          <button key={t} className={cn("chip", tab === t && "active")} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <Empty
          title={`No ${tab.toLowerCase()} opportunities yet`}
          action={
            <button className="btn" onClick={() => onAdd()}>
              Add one <ArrowRight size={12} />
            </button>
          }
        >
          {tab === "Saved"
            ? "Hit Save on any card and it will live here, offline."
            : tab === "Applied"
              ? "Mark an opportunity applied from its details panel to track it here."
              : "Anything you hide stops appearing in your feed."}
        </Empty>
      ) : tab === "Custom" ? (
        <div className="panel">
          {list.map((o: Opportunity) => (
            <div key={o.id} className="source-row">
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="src-name">{o.title}</div>
                <div className="src-url">
                  {o.category} · {o.mode} · {deadlineLabel(o.deadline)} · {matchScore(o, interests, settings.discovery)}% match
                </div>
              </div>
              <button className="btn small" onClick={() => onOpenOpp(o)}>Open</button>
              <button className="icon-btn" onClick={() => removeCustom(o.id)} aria-label="Delete">
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="cards">
          {list.map((o) => (
            <OpportunityCard
              key={o.id}
              opp={o}
              interests={interests}
              status={statuses[o.id] ?? "none"}
              score={matchScore(o, interests, settings.discovery)}
              comparing={false}
              onOpen={() => onOpenOpp(o)}
              onSave={() => setStatus(o.id, statuses[o.id] === "saved" ? "none" : "saved")}
              onHide={() => setStatus(o.id, (statuses[o.id] ?? "none") === "hidden" ? "none" : "hidden")}
              hideLabel={(statuses[o.id] ?? "none") === "hidden" ? "Unhide" : "Hide"}
            />
          ))}
        </div>
      )}
    </div>
  );
}
