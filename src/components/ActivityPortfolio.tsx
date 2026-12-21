import { useMemo } from "react";
import type { StudyDay } from "../lib/types";
import { formatDay, formatFocus, heatmapWeeks, parseDayKey, studyStats } from "../lib/study";

/* Activity portfolio: one row of headline numbers above a year of study squares.
   Colors are fixed to the dark reference card so it reads the same in every theme. */
export function ActivityPortfolio({ activity }: { activity: Record<string, StudyDay> }) {
  const today = useMemo(() => new Date(), []);
  const stats = useMemo(() => studyStats(activity, today), [activity, today]);
  const weeks = useMemo(() => heatmapWeeks(activity, 53, today), [activity, today]);

  const peakLabel = stats.peakKey ? `Peak day, ${formatDay(parseDayKey(stats.peakKey))}` : "Peak day";
  const items = [
    {
      label: "Study time",
      value: formatFocus(stats.totalSeconds),
      tip: "Total time logged across every finished focus session.",
    },
    {
      label: "Sessions",
      value: String(stats.totalSessions),
      tip: "Focus sessions that ran to the end of the timer.",
    },
    {
      label: peakLabel,
      value: stats.peakKey ? formatFocus(stats.peakSeconds) : "—",
      tip: "Your best study day so far.",
    },
    {
      label: "Current streak",
      value: `${stats.currentStreak} ${stats.currentStreak === 1 ? "day" : "days"}`,
      tip: "Study days in a row, counting today or yesterday.",
    },
    {
      label: "Longest streak",
      value: `${stats.longestStreak} ${stats.longestStreak === 1 ? "day" : "days"}`,
      tip: "Your longest run of study days.",
    },
  ];

  return (
    <section className="panel pf-panel" aria-label="Activity portfolio">
      <div className="pf-stats">
        {items.map((item) => (
          <div className="pf-stat" key={item.label}>
            <div className="pf-label">
              {item.label}
              <span className="pf-help" title={item.tip} aria-label={item.tip}>
                ?
              </span>
            </div>
            <div className="pf-value">{item.value}</div>
          </div>
        ))}
      </div>

      <div className="pf-scroll">
        <div className="pf-grid" role="img" aria-label="Study activity for the last 53 weeks">
          {weeks.map((col, wi) => (
            <div className="pf-week" key={col[0]?.key ?? wi}>
              {col.map((cell) => (
                <span
                  key={cell.key}
                  className={`pf-cell${cell.future ? " future" : ""}`}
                  data-level={cell.future ? 0 : cell.level}
                  title={
                    cell.future
                      ? ""
                      : `${formatDay(cell.date)} · ${cell.seconds > 0 ? formatFocus(cell.seconds) : "No study"}`
                  }
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="pf-foot">
        <span>
          {stats.activeDays} active {stats.activeDays === 1 ? "day" : "days"} in the last year
        </span>
        <span className="pf-legend">
          Less
          {([0, 1, 2, 3, 4] as const).map((level) => (
            <i key={level} className="pf-cell" data-level={level} />
          ))}
          More
        </span>
      </div>
    </section>
  );
}
