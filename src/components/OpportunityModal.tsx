import { useState } from "react";
import {
  Bookmark,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Sparkles,
  Trophy,
} from "lucide-react";
import { useMirana } from "../lib/store";
import { CATEGORIES, MODES, type Opportunity } from "../lib/types";
import { cn, dateRange, deadlineLabel, matchScore, uid } from "../lib/utils";
import { Field, Modal, ModalHead, Tag } from "./ui";

export function OpportunityDetail({
  opp,
  onClose,
  onCompare,
}: {
  opp: Opportunity | null;
  onClose: () => void;
  onCompare?: (opp: Opportunity) => void;
}) {
  const { interests, statuses, setStatus, settings } = useMirana();
  if (!opp) return null;
  const status = statuses[opp.id] ?? "none";
  const score = matchScore(opp, interests, settings.discovery);
  const matched = opp.tags.filter((t) => interests.includes(t));

  return (
    <Modal open={Boolean(opp)} onClose={onClose} width={740}>
      <ModalHead
        title={opp.title}
        sub={
          <span className="flex wrap" style={{ gap: 6 }}>
            <Tag className="accent">{opp.category}</Tag>
            <Tag variant={opp.mode}>{opp.mode}</Tag>
            <span className="mono tiny muted">{opp.source}</span>
          </span>
        }
        onClose={onClose}
      />
      <div className="modal-body">
        <div className="widget-grid" style={{ gap: 12 }}>
          <div className="span-8">
            <div className="eyebrow" style={{ marginBottom: 8 }}>About</div>
            <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.75, color: "color-mix(in srgb, var(--text) 84%, transparent)" }}>
              {opp.description}
            </p>
            <div className="flex wrap mt-16" style={{ gap: 6 }}>
              {opp.tags.map((t) => (
                <Tag key={t} className={cn(interests.includes(t) && "accent")}>
                  {t}
                </Tag>
              ))}
            </div>
            <div className="split mt-16">
              <div className="panel" style={{ padding: 12 }}>
                <div className="eyebrow" style={{ marginBottom: 5 }}><CalendarDays size={10} /> Schedule</div>
                <div className="small">{dateRange(opp)}</div>
                <div className="tiny muted mt-8">{deadlineLabel(opp.deadline)}</div>
              </div>
              <div className="panel" style={{ padding: 12 }}>
                <div className="eyebrow" style={{ marginBottom: 5 }}><MapPin size={10} /> Where</div>
                <div className="small">{opp.location ?? (opp.mode === "Online" ? "Remote, worldwide" : "See organiser page")}</div>
                <div className="tiny muted mt-8">{opp.org}</div>
              </div>
            </div>
            {opp.prize ? (
              <div className="flex mt-16" style={{ gap: 8, fontSize: 12 }}>
                <Trophy size={13} className="accent" />
                <span className="muted">Prize pool</span>
                <span>{opp.prize}</span>
              </div>
            ) : null}
          </div>
          <div className="span-4">
            <div className="panel" style={{ padding: 14 }}>
              <div className="eyebrow" style={{ marginBottom: 10 }}><Sparkles size={10} /> Match</div>
              <div style={{ fontFamily: "var(--font-head)", fontSize: 34, lineHeight: 1 }}>{score}<small style={{ fontSize: 13, color: "var(--muted)" }}>%</small></div>
              <div className="tiny muted mt-8" style={{ lineHeight: 1.6 }}>
                {matched.length
                  ? `Overlaps your interests: ${matched.join(", ")}.`
                  : "No direct interest overlap yet — add tags in Settings → Interests."}
              </div>
              <div className="mt-16" style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                <button
                  className={cn("btn small", status === "saved" && "primary")}
                  onClick={() => setStatus(opp.id, status === "saved" ? "none" : "saved")}
                >
                  <Bookmark size={12} fill={status === "saved" ? "currentColor" : "none"} />
                  {status === "saved" ? "Saved" : "Save"}
                </button>
                <button
                  className={cn("btn small", status === "applied" && "primary")}
                  onClick={() => setStatus(opp.id, status === "applied" ? "none" : "applied")}
                >
                  <CheckCircle2 size={12} />
                  {status === "applied" ? "Applied" : "Mark applied"}
                </button>
                {onCompare ? (
                  <button className="btn small ghost" onClick={() => { onCompare(opp); onClose(); }}>
                    Compare
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="modal-foot">
        <a className="btn primary" href={opp.url} target="_blank" rel="noreferrer">
          <ExternalLink size={13} />
          Open original listing
        </a>
        <span className="kbd-line" style={{ marginLeft: "auto" }}>
          {opp.custom ? "Custom entry · stored locally" : `Curated source · ${opp.source}`}
        </span>
      </div>
    </Modal>
  );
}

export function AddOpportunityModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { addCustom, toast } = useMirana();
  const [form, setForm] = useState({
    title: "",
    org: "",
    category: "Hackathon",
    mode: "Online",
    deadline: "",
    startsAt: "",
    description: "",
    tags: "",
    url: "",
    location: "",
    prize: "",
    cover: "",
  });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = () => {
    if (!form.title.trim()) {
      toast("Give the opportunity a title", "error");
      return;
    }
    addCustom({
      id: uid("custom"),
      title: form.title.trim(),
      org: form.org.trim() || "Self-listed",
      category: form.category as Opportunity["category"],
      mode: form.mode as Opportunity["mode"],
      deadline: form.deadline || null,
      startsAt: form.startsAt || null,
      endsAt: null,
      description: form.description.trim() || "Added to MIRANA manually.",
      tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
      url: form.url.trim() || "https://unstop.com",
      location: form.location.trim() || undefined,
      prize: form.prize.trim() || undefined,
      cover: form.cover.trim() || undefined,
      source: "Custom",
      custom: true,
      hue: 250,
    });
    toast("Opportunity added to your universe", "success");
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} width={680}>
      <ModalHead title="Add an opportunity" sub="Anything you find anywhere — stored locally, never uploaded." onClose={onClose} />
      <div className="modal-body">
        <div className="split">
          <Field label="Title">
            <input className="input" value={form.title} onChange={set("title")} placeholder="e.g. ETHIndia 2027" />
          </Field>
          <Field label="Organiser">
            <input className="input" value={form.org} onChange={set("org")} placeholder="e.g. Devfolio" />
          </Field>
        </div>
        <div className="triple">
          <Field label="Type">
            <select className="select" value={form.category} onChange={set("category")}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Mode">
            <select className="select" value={form.mode} onChange={set("mode")}>
              {MODES.map((m) => <option key={m}>{m}</option>)}
            </select>
          </Field>
          <Field label="Deadline">
            <input className="input" type="date" value={form.deadline} onChange={set("deadline")} />
          </Field>
        </div>
        <div className="split">
          <Field label="Starts">
            <input className="input" type="date" value={form.startsAt} onChange={set("startsAt")} />
          </Field>
          <Field label="Tags (comma separated)">
            <input className="input" value={form.tags} onChange={set("tags")} placeholder="AI / ML, Web Dev" />
          </Field>
        </div>
        <Field label="Description">
          <textarea className="textarea" value={form.description} onChange={set("description")} placeholder="What is it, who is it for, why does it matter?" />
        </Field>
        <div className="split">
          <Field label="Apply / info URL">
            <input className="input" value={form.url} onChange={set("url")} placeholder="https://" />
          </Field>
          <Field label="Location">
            <input className="input" value={form.location} onChange={set("location")} placeholder="Remote / city" />
          </Field>
        </div>
        <div className="split">
          <Field label="Prize">
            <input className="input" value={form.prize} onChange={set("prize")} placeholder="₹1,00,000" />
          </Field>
          <Field label="Cover image URL" hint="Optional. Paste any image URL for a custom cover.">
            <input className="input" value={form.cover} onChange={set("cover")} placeholder="https://" />
          </Field>
        </div>
      </div>
      <div className="modal-foot">
        <button className="btn primary" onClick={submit}>Add opportunity</button>
        <button className="btn ghost" onClick={onClose}>Cancel</button>
      </div>
    </Modal>
  );
}

export function CompareModal({
  items,
  open,
  onClose,
}: {
  items: Opportunity[];
  open: boolean;
  onClose: () => void;
}) {
  const { interests, settings } = useMirana();
  if (!open) return null;
  return (
    <Modal open={open} onClose={onClose} width={860}>
      <ModalHead title="Compare opportunities" sub={`${items.length} selected · ranked by your interests`} onClose={onClose} />
      <div className="modal-body" style={{ paddingTop: 8 }}>
        {items.length === 0 ? (
          <p className="small muted">Nothing selected yet. Use “Compare” on any card.</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="compare-table">
              <thead>
                <tr>
                  <th>Field</th>
                  {items.map((o) => <th key={o.id}>{o.title}</th>)}
                </tr>
              </thead>
              <tbody>
                <tr><td>Match</td>{items.map((o) => <td key={o.id}>{matchScore(o, interests, settings.discovery)}%</td>)}</tr>
                <tr><td>Type</td>{items.map((o) => <td key={o.id}>{o.category}</td>)}</tr>
                <tr><td>Mode</td>{items.map((o) => <td key={o.id}>{o.mode}</td>)}</tr>
                <tr><td>Deadline</td>{items.map((o) => <td key={o.id}>{deadlineLabel(o.deadline)}</td>)}</tr>
                <tr><td>Dates</td>{items.map((o) => <td key={o.id}>{dateRange(o)}</td>)}</tr>
                <tr><td>Prize</td>{items.map((o) => <td key={o.id}>{o.prize ?? "—"}</td>)}</tr>
                <tr><td>Location</td>{items.map((o) => <td key={o.id}>{o.location ?? "—"}</td>)}</tr>
                <tr><td>Tags</td>{items.map((o) => <td key={o.id}>{o.tags.join(", ") || "—"}</td>)}</tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
      <div className="modal-foot">
        <button className="btn ghost" onClick={onClose}>Close</button>
      </div>
    </Modal>
  );
}
