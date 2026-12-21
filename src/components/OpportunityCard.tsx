import { Bookmark, ExternalLink, GitCompare, ArrowUpRight, CalendarClock, EyeOff } from "lucide-react";
import type { Opportunity, OppStatus } from "../lib/types";
import { categoryClass, cn, daysUntil, deadlineLabel, matchScore } from "../lib/utils";
import { MatchRing } from "./ui";

interface Props {
  opp: Opportunity;
  interests: string[];
  status: OppStatus;
  score?: number;
  comparing: boolean;
  onOpen: () => void;
  onSave: () => void;
  onCompare?: () => void;
  onHide?: () => void;
  hideLabel?: string;
}

export function OpportunityCard({
  opp,
  interests,
  status,
  score,
  comparing,
  onOpen,
  onSave,
  onCompare,
  onHide,
  hideLabel = "Hide",
}: Props) {
  const match = score ?? matchScore(opp, interests);
  const d = daysUntil(opp.deadline);
  const primaryTag = opp.tags.find((t) => interests.includes(t));

  return (
    <article className="opp-card">
      <div
        className="opp-cover"
        style={{
          ["--hue" as string]: opp.hue ?? 226,
          backgroundImage: opp.cover ? `linear-gradient(180deg, rgba(0,0,0,.1), rgba(0,0,0,.55)), url("${opp.cover}")` : undefined,
        }}
        onClick={onOpen}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === "Enter" && onOpen()}
      >
        <span className="cover-glyph">{opp.category.slice(0, 2).toUpperCase()}</span>
        <div className="opp-cover-tags">
          <span className={cn("tag", "accent", categoryClass(opp.category))}>{opp.category}</span>
          <span className={cn("tag", `mode-${opp.mode.toLowerCase()}`)}>
            <i className="dot" style={{ background: "currentColor" }} />
            {opp.mode}
          </span>
        </div>
        <MatchRing score={match} />
        <span className="opp-cover-org">{opp.org}</span>
      </div>

      <div className="opp-body">
        <h3 className="opp-title" onClick={onOpen} style={{ cursor: "pointer" }}>
          {opp.title}
        </h3>
        <div className={cn("opp-deadline", d !== null && d >= 0 && d <= 3 && "urgent")}>
          <CalendarClock size={11} />
          {deadlineLabel(opp.deadline)}
          {opp.startsAt ? <span className="muted"> · {opp.startsAt.slice(5).replace("-", "/")}</span> : null}
        </div>
        <div className="opp-match">
          {opp.tags.length ? (
            <>
              Matches <b>{primaryTag ?? opp.tags[0]}</b>
              {opp.tags.length > 1 && !primaryTag ? `, ${opp.tags[1]}` : ""}
            </>
          ) : (
            <span className="muted">Imported opportunity</span>
          )}
        </div>
      </div>

      <div className="opp-foot">
        <button
          className={cn("link-btn", status === "saved" && "on")}
          onClick={onSave}
          title={status === "saved" ? "Remove from saved" : "Save opportunity"}
        >
          <Bookmark size={13} fill={status === "saved" ? "currentColor" : "none"} />
          {status === "saved" ? "Saved" : "Save"}
        </button>
        {onHide ? (
          <button className="link-btn" onClick={onHide} title={`${hideLabel} — hides from the feed`}>
            <EyeOff size={13} />
            {hideLabel}
          </button>
        ) : onCompare ? (
          <button className={cn("link-btn", comparing && "on")} onClick={onCompare} title="Add to compare">
            <GitCompare size={13} />
            Compare
          </button>
        ) : null}
        <span className="spacer" />
        <button className="link-btn" onClick={onOpen}>
          Details
          <ArrowUpRight size={12} />
        </button>
        <a
          className="link-btn"
          href={opp.url}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => e.stopPropagation()}
          title="Open the original listing"
          style={{ border: "1px solid var(--border)", padding: "5px 9px" }}
        >
          <ExternalLink size={12} />
          Open
        </a>
      </div>
    </article>
  );
}
