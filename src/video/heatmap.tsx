// A calendar heatmap (weeks as columns, Monday at the top) of the prompts per day.
// The longest run of consecutive days gets a white outline; cells appear column by column.
import React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";

const DAY = 86400000;
const t = (iso: string) => Date.parse(`${iso}T12:00:00Z`);
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const monday = (ms: number) => ms - ((new Date(ms).getUTCDay() + 6) % 7) * DAY;

/** The dates of the longest run of consecutive active days (first one wins on a tie). */
export function longestRun(days: Record<string, number>): Set<string> {
  const keys = Object.keys(days).sort();
  let best: string[] = [];
  let cur: string[] = [];
  for (const k of keys) {
    cur = cur.length && t(k) - t(cur[cur.length - 1]) === DAY ? [...cur, k] : [k];
    if (cur.length > best.length) best = cur;
  }
  return new Set(best);
}

export const Heatmap: React.FC<{ days: Record<string, number>; from: string; to: string; color: string; streak: number; start?: number; width?: number }> = ({ days, from, to, color, start = 0, width = 920 }) => {
  const frame = useCurrentFrame();
  const first = monday(t(from));
  const weeks = Math.max(1, Math.floor((t(to) - first) / DAY / 7) + 1);
  const gap = weeks > 30 ? 3 : 6;
  const cell = Math.max(6, Math.min(44, Math.floor((width - gap * (weeks - 1)) / weeks)));
  const max = Math.max(...Object.values(days), 1);
  const run = longestRun(days);
  const cols = Array.from({ length: weeks }, (_, w) => w);
  return (
    <div style={{ display: "flex", gap, justifyContent: "flex-start" }}>
      {cols.map((w) => {
        const a = interpolate(frame, [start + w * 1.2, start + w * 1.2 + 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
        return (
          <div key={w} style={{ display: "flex", flexDirection: "column", gap, opacity: a, transform: `translateY(${(1 - a) * 12}px)` }}>
            {Array.from({ length: 7 }, (_, d) => {
              const ms = first + (w * 7 + d) * DAY;
              const key = iso(ms);
              const inRange = ms >= t(from) && ms <= t(to);
              const n = days[key] ?? 0;
              const level = n === 0 ? 0 : 0.28 + 0.72 * Math.sqrt(n / max);
              return (
                <div
                  key={d}
                  style={{
                    width: cell,
                    height: cell,
                    borderRadius: Math.max(3, cell / 4),
                    background: !inRange ? "transparent" : n === 0 ? "rgba(255,255,255,0.08)" : color,
                    opacity: !inRange ? 0 : n === 0 ? 1 : level,
                    outline: run.has(key) ? "3px solid #fff" : "none",
                    outlineOffset: -2,
                  }}
                />
              );
            })}
          </div>
        );
      })}
    </div>
  );
};
