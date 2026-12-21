import type { Category, DiscoverySettings, Opportunity, OppStatus } from "./types";

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export function daysUntil(iso: string | null): number | null {
  if (!iso) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const d = new Date(`${iso}T23:59:59`).getTime();
  return Math.ceil((d - today) / 86_400_000);
}

export function deadlineLabel(iso: string | null): string {
  const d = daysUntil(iso);
  if (d === null) return "No published deadline";
  if (d < 0) return "Closed";
  if (d === 0) return "Closes today";
  if (d === 1) return "Closes tomorrow";
  if (d <= 7) return `Closes in ${d} days`;
  return `Closes ${formatDate(iso)}`;
}

export function formatDate(iso: string | null, opts?: Intl.DateTimeFormatOptions): string {
  if (!iso) return "—";
  return new Date(`${iso}T12:00:00`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: opts?.year === "numeric" ? "numeric" : undefined,
    ...opts,
  });
}

export function dateRange(opp: Opportunity): string {
  if (opp.startsAt && opp.endsAt && opp.startsAt !== opp.endsAt) {
    const sameMonth = opp.startsAt.slice(0, 7) === opp.endsAt.slice(0, 7);
    const year = opp.startsAt.slice(0, 4) === new Date().getFullYear().toString() ? undefined : "numeric";
    return `${formatDate(opp.startsAt)} – ${sameMonth ? formatDate(opp.endsAt) : `${formatDate(opp.endsAt)}`}${
      year ? `, ${year}` : ""
    }`;
  }
  if (opp.startsAt) return formatDate(opp.startsAt, { year: "numeric" });
  return "Dates pending";
}

export function isExpired(opp: Opportunity): boolean {
  const deadline = opp.deadline ?? opp.endsAt;
  if (!deadline) return false;
  const d = daysUntil(deadline);
  return d !== null && d < 0;
}

/** Deterministic interest/urgency match score, 40–99. */
export function matchScore(opp: Opportunity, interests: string[], prefs?: DiscoverySettings): number {
  let score = 46;
  const overlap = opp.tags.filter((t) => interests.includes(t)).length;
  score += Math.min(overlap, 3) * 13;
  if (opp.featured) score += 4;
  const d = daysUntil(opp.deadline);
  if (d !== null && d >= 0 && d <= 7) score += 6;
  if (d !== null && d >= 0 && d <= 3) score += 4;
  if (prefs) {
    const modeOk =
      (opp.mode === "Online" && prefs.online) ||
      (opp.mode === "Offline" && prefs.offline) ||
      (opp.mode === "Hybrid" && prefs.hybrid);
    if (modeOk) score += 3;
  }
  const jitter = (opp.id.charCodeAt(0) + opp.id.length * 7) % 9;
  return Math.max(34, Math.min(99, score + jitter - 4));
}

export function filterOpportunities(
  items: Opportunity[],
  prefs: DiscoverySettings,
  statuses: Record<string, OppStatus>,
  query: string,
  filter: string,
  only: "all" | "saved" | "applied" | "hidden",
  interests: string[],
): Opportunity[] {
  const q = query.trim().toLowerCase();
  return items
    .filter((o) => {
      if (prefs.hideExpired && isExpired(o) && filter !== "Expired" && !o.custom) return false;
      if (!prefs.categories.includes(o.category)) return false;
      const modeAllowed =
        (o.mode === "Online" && prefs.online) ||
        (o.mode === "Offline" && prefs.offline) ||
        (o.mode === "Hybrid" && prefs.hybrid);
      if (!modeAllowed) return false;
      if (matchScore(o, interests, prefs) < prefs.minMatch) return false;
      const status = statuses[o.id] ?? "none";
      if (only === "saved" && status !== "saved") return false;
      if (only === "applied" && status !== "applied") return false;
      if (only === "hidden" && status !== "hidden") return false;
      if (filter !== "All" && filter !== "Expired" && filter !== "Upcoming" && filter !== "Closing soon") {
        if (filter !== o.category && filter !== o.mode) return false;
      }
      if (filter === "Closing soon") {
        const d = daysUntil(o.deadline);
        if (d === null || d < 0 || d > 7) return false;
      }
      if (filter === "Upcoming") {
        const d = daysUntil(o.deadline);
        if (d !== null && d < 0) return false;
      }
      if (filter === "Expired" && !isExpired(o)) return false;
      if (q) {
        const hay = [o.title, o.org, o.description, o.category, o.mode, o.location ?? "", ...o.tags]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (prefs.sort === "alpha") return a.title.localeCompare(b.title);
      if (prefs.sort === "newest") return b.id.localeCompare(a.id);
      if (prefs.sort === "deadline") {
        const ad = daysUntil(a.deadline);
        const bd = daysUntil(b.deadline);
        return (ad === null ? 9999 : ad) - (bd === null ? 9999 : bd);
      }
      return matchScore(b, interests, prefs) - matchScore(a, interests, prefs);
    });
}

export function categoryClass(c: Category | string): string {
  return `cat-${String(c).toLowerCase().replace(/[^a-z]/g, "")}`;
}

export function greeting(date = new Date()): string {
  const h = date.getHours();
  if (h < 5) return "Still up";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  if (h < 21) return "Good evening";
  return "Good night";
}

export function clock(date: Date): string {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
}

export function mmss(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

export function uid(prefix = "id"): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}
