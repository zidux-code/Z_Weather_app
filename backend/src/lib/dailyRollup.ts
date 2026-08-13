import type { DayPoint, HourPoint, SkyCondition } from "../sources/types.js";

/** Picks the most frequently occurring condition in a list, ignoring "unknown" when a better option exists. */
export function majorityCondition(conditions: SkyCondition[]): SkyCondition {
  const counts = new Map<SkyCondition, number>();
  for (const c of conditions) counts.set(c, (counts.get(c) ?? 0) + 1);
  counts.delete("unknown");
  let best: SkyCondition = "unknown";
  let bestCount = 0;
  for (const [condition, count] of counts) {
    if (count > bestCount) {
      best = condition;
      bestCount = count;
    }
  }
  return best;
}

/** Collapses hourly points from a single source into per-day min/max/sum summaries. */
export function groupHourlyIntoDaily(hourly: HourPoint[]): DayPoint[] {
  const byDate = new Map<string, HourPoint[]>();
  for (const point of hourly) {
    const date = point.time.slice(0, 10);
    const bucket = byDate.get(date) ?? [];
    bucket.push(point);
    byDate.set(date, bucket);
  }

  const days: DayPoint[] = [];
  for (const [date, points] of Array.from(byDate.entries()).sort(([a], [b]) => a.localeCompare(b))) {
    const temps = points.map((p) => p.temperatureC).filter((t): t is number => t != null);
    const precip = points.map((p) => p.precipitationMm).filter((p): p is number => p != null);
    const winds = points.map((p) => p.windSpeedMs).filter((w): w is number => w != null);
    days.push({
      date,
      temperatureMinC: temps.length ? Math.min(...temps) : null,
      temperatureMaxC: temps.length ? Math.max(...temps) : null,
      precipitationMm: precip.length ? round(precip.reduce((a, b) => a + b, 0)) : null,
      windSpeedMs: winds.length ? round(winds.reduce((a, b) => a + b, 0) / winds.length) : null,
      condition: majorityCondition(points.map((p) => p.condition)),
    });
  }
  return days;
}

function round(n: number): number {
  return Math.round(n * 10) / 10;
}
