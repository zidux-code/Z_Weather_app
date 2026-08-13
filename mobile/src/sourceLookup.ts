import type { HourPoint, SourceForecast, SourceId } from "./types";

/** Finds what each source reported for the given hour bucket (truncated to yyyy-MM-ddTHH), for the comparison view. */
export function hourlyBySource(sources: SourceForecast[], isoHour: string): Array<{ source: SourceId; point: HourPoint | null; error?: string }> {
  const key = isoHour.slice(0, 13);
  return sources.map((s) => {
    if (s.error) return { source: s.source, point: null, error: s.error };
    const point = s.hourly.find((p) => p.time.slice(0, 13) === key) ?? null;
    return { source: s.source, point };
  });
}
