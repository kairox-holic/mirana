import type { ReactNode } from "react";
import { X, type LucideIcon } from "lucide-react";
import { cn } from "../lib/utils";

export function Toggle({
  on,
  onChange,
  label,
}: {
  on: boolean;
  onChange: (next: boolean) => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      className={cn("toggle", on && "on")}
      aria-label={label ?? "Toggle"}
      aria-pressed={on}
      onClick={() => onChange(!on)}
    />
  );
}

export function Stat({
  value,
  label,
  icon: Icon,
}: {
  value: number | string;
  label: string;
  icon?: LucideIcon;
}) {
  return (
    <div className="stat">
      {Icon ? (
        <span className="stat-icon">
          <Icon size={14} strokeWidth={1.6} />
        </span>
      ) : null}
      <b>{value}</b>
      <small>{label}</small>
    </div>
  );
}

export function MatchRing({ score }: { score: number }) {
  return (
    <span
      className="match-ring"
      style={{ ["--score" as string]: score }}
      title={`${score}% interest match`}
    >
      {score}
    </span>
  );
}

export function Tag({
  children,
  variant,
  className,
}: {
  children: ReactNode;
  variant?: string;
  className?: string;
}) {
  return <span className={cn("tag", variant && `mode-${variant.toLowerCase()}`, className)}>{children}</span>;
}

export function Modal({
  open,
  onClose,
  children,
  width,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  width?: number;
}) {
  if (!open) return null;
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ width: width ? `min(${width}px, 100%)` : undefined }} role="dialog" aria-modal="true">
        {children}
      </div>
    </div>
  );
}

export function ModalHead({
  title,
  sub,
  onClose,
  actions,
}: {
  title: ReactNode;
  sub?: ReactNode;
  onClose: () => void;
  actions?: ReactNode;
}) {
  return (
    <div className="modal-head">
      <div style={{ minWidth: 0, flex: 1 }}>
        <div className="eyebrow" style={{ marginBottom: 6 }}>
          Opportunity
        </div>
        <h2 style={{ margin: 0, fontSize: 19, fontWeight: 600, lineHeight: 1.35, fontFamily: "var(--font-head)" }}>
          {title}
        </h2>
        {sub ? <div className="small muted" style={{ marginTop: 5 }}>{sub}</div> : null}
      </div>
      {actions}
      <button className="icon-btn" onClick={onClose} aria-label="Close">
        <X size={15} />
      </button>
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="field">
      <label>{label}</label>
      {children}
      {hint ? <div className="hint">{hint}</div> : null}
    </div>
  );
}

export function SectionCard({
  title,
  desc,
  children,
  actions,
}: {
  title: string;
  desc?: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="setting-section">
      <div className="between mb-16" style={{ alignItems: "flex-start" }}>
        <div>
          <h3>{title}</h3>
          {desc ? <p className="desc" style={{ margin: 0 }}>{desc}</p> : null}
        </div>
        {actions}
      </div>
      {children}
    </div>
  );
}

export function RowToggle({
  title,
  sub,
  on,
  onChange,
}: {
  title: string;
  sub?: string;
  on: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="row-toggle">
      <div>
        <div className="rt-title">{title}</div>
        {sub ? <div className="rt-sub">{sub}</div> : null}
      </div>
      <Toggle on={on} onChange={onChange} label={title} />
    </div>
  );
}

export function Empty({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <b>{title}</b>
      {children}
      {action ? <div style={{ marginTop: 14 }}>{action}</div> : null}
    </div>
  );
}
