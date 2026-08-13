import type { HourPoint, DayPoint, SkyCondition, SourceForecast, SourceId } from "../sources/types.js";
import { circularMeanDegrees, round1, spread, weightedMean, weightedMedian, type WeightedValue } from "./stats.js";

export type SourceWeights = Partial<Record<SourceId, number>>;

const DEFAULT_WEIGHTS: Required<SourceWeights> = {
  yr: 1.0,
  smhi: 1.0,
  accuweather: 0.9,
  klart: 0.8,
  storm: 0.8,
};

/** Temperature spread (°C) across sources at/above which we consider confidence "low". */
const HIGH_DISAGREEMENT_THRESHOLD_C = 4;

export interface AggregatedHourPoint {
  time: string;
  temperatureC: number | null;
  temperatureSpreadC: number | null;
  precipitationMm: number | null;
  precipitationProbabilityPercent: number | null;
  windSpeedMs: number | null;
  windDirectionDeg: number | null;
  humidityPercent: number | null;
  pressureHpa: number | null;
  condition: SkyCondition;
  /** 0-100: how much the contributing sources agree, scaled by how many sources contributed. */
  confidencePercent: number;
  contributingSources: SourceId[];
}

export interface AggregatedDayPoint {
  date: string;
  temperatureMinC: number | null;
  temperatureMaxC: number | null;
  precipitationMm: number | null;
  windSpeedMs: number | null;
  condition: SkyCondition;
  confidencePercent: number;
  contributingSources: SourceId[];
}

export interface AggregatedForecast {
  location: { lat: number; lon: number };
  generatedAt: string;
  hourly: AggregatedHourPoint[];
  daily: AggregatedDayPoint[];
  sourcesUsed: SourceId[];
  sourceErrors: Partial<Record<SourceId, string>>;
}

function weight(source: SourceId, weights: SourceWeights): number {
  return weights[source] ?? DEFAULT_WEIGHTS[source] ?? 1;
}

function weightedValues(entries: Array<{ source: SourceId; value: number | null }>, weights: SourceWeights): WeightedValue[] {
  return entries
    .filter((e): e is { source: SourceId; value: number } => e.value != null)
    .map((e) => ({ value: e.value, weight: weight(e.source, weights) }));
}

function majorityCondition(entries: Array<{ source: SourceId; condition: SkyCondition }>, weights: SourceWeights): SkyCondition {
  const scores = new Map<SkyCondition, number>();
  for (const { source, condition } of entries) {
    if (condition === "unknown") continue;
    scores.set(condition, (scores.get(condition) ?? 0) + weight(source, weights));
  }
  let best: SkyCondition = "unknown";
  let bestScore = 0;
  for (const [condition, score] of scores) {
    if (score > bestScore) {
      best = condition;
      bestScore = score;
    }
  }
  return best;
}

/** Confidence blends how tightly sources agree with how many of them weighed in. */
function confidenceFromSpread(tempSpreadC: number | null, numSources: number, maxPossibleSources: number): number {
  if (numSources === 0) return 0;
  if (numSources === 1 || tempSpreadC == null) {
    // Single source: no cross-check possible, so cap confidence even if that
    // source is usually reliable.
    return 55;
  }
  const agreement = 1 - Math.min(tempSpreadC / HIGH_DISAGREEMENT_THRESHOLD_C, 1);
  const coverage = Math.min(numSources / maxPossibleSources, 1);
  return Math.round(100 * (0.75 * agreement + 0.25 * coverage));
}

function hourKey(isoTime: string): string {
  // Truncate to the hour so sources with slightly different timestamps
  // (on-the-hour vs a few seconds off) still align into the same bucket.
  return isoTime.slice(0, 13);
}

export function aggregateForecasts(forecasts: SourceForecast[], weights: SourceWeights = {}): AggregatedForecast {
  const usable = forecasts.filter((f) => !f.error);
  const sourceErrors: Partial<Record<SourceId, string>> = {};
  for (const f of forecasts) {
    if (f.error) sourceErrors[f.source] = f.error;
  }

  const location = forecasts[0]?.location ?? { lat: 0, lon: 0 };
  const maxPossibleSources = forecasts.length;

  // --- hourly ---
  const hourBuckets = new Map<string, Array<{ source: SourceId; point: HourPoint }>>();
  for (const f of usable) {
    for (const point of f.hourly) {
      const key = hourKey(point.time);
      const bucket = hourBuckets.get(key) ?? [];
      bucket.push({ source: f.source, point });
      hourBuckets.set(key, bucket);
    }
  }

  const hourly: AggregatedHourPoint[] = Array.from(hourBuckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, entries]) => {
      const temps = weightedValues(entries.map((e) => ({ source: e.source, value: e.point.temperatureC })), weights);
      const tempSpread = spread(temps.map((t) => t.value));
      const precip = weightedValues(entries.map((e) => ({ source: e.source, value: e.point.precipitationMm })), weights);
      const precipProb = weightedValues(entries.map((e) => ({ source: e.source, value: e.point.precipitationProbabilityPercent })), weights);
      const windSpeed = weightedValues(entries.map((e) => ({ source: e.source, value: e.point.windSpeedMs })), weights);
      const windDir = weightedValues(entries.map((e) => ({ source: e.source, value: e.point.windDirectionDeg })), weights);
      const humidity = weightedValues(entries.map((e) => ({ source: e.source, value: e.point.humidityPercent })), weights);
      const pressure = weightedValues(entries.map((e) => ({ source: e.source, value: e.point.pressureHpa })), weights);

      const temperatureC = weightedMedian(temps);
      return {
        time: `${key}:00:00.000Z`,
        temperatureC: temperatureC != null ? round1(temperatureC) : null,
        temperatureSpreadC: tempSpread != null ? round1(tempSpread) : null,
        precipitationMm: precip.length ? round1(weightedMedian(precip)!) : null,
        precipitationProbabilityPercent: precipProb.length ? Math.round(weightedMean(precipProb)!) : null,
        windSpeedMs: windSpeed.length ? round1(weightedMedian(windSpeed)!) : null,
        windDirectionDeg: windDir.length ? Math.round(circularMeanDegrees(windDir)!) : null,
        humidityPercent: humidity.length ? Math.round(weightedMean(humidity)!) : null,
        pressureHpa: pressure.length ? Math.round(weightedMean(pressure)!) : null,
        condition: majorityCondition(
          entries.map((e) => ({ source: e.source, condition: e.point.condition })),
          weights
        ),
        confidencePercent: confidenceFromSpread(tempSpread, entries.length, maxPossibleSources),
        contributingSources: entries.map((e) => e.source),
      };
    });

  // --- daily ---
  const dayBuckets = new Map<string, Array<{ source: SourceId; point: DayPoint }>>();
  for (const f of usable) {
    for (const point of f.daily) {
      const bucket = dayBuckets.get(point.date) ?? [];
      bucket.push({ source: f.source, point });
      dayBuckets.set(point.date, bucket);
    }
  }

  const daily: AggregatedDayPoint[] = Array.from(dayBuckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, entries]) => {
      const mins = weightedValues(entries.map((e) => ({ source: e.source, value: e.point.temperatureMinC })), weights);
      const maxs = weightedValues(entries.map((e) => ({ source: e.source, value: e.point.temperatureMaxC })), weights);
      const precip = weightedValues(entries.map((e) => ({ source: e.source, value: e.point.precipitationMm })), weights);
      const wind = weightedValues(entries.map((e) => ({ source: e.source, value: e.point.windSpeedMs })), weights);
      const maxSpread = spread(maxs.map((m) => m.value));

      return {
        date,
        temperatureMinC: mins.length ? round1(weightedMedian(mins)!) : null,
        temperatureMaxC: maxs.length ? round1(weightedMedian(maxs)!) : null,
        precipitationMm: precip.length ? round1(weightedMedian(precip)!) : null,
        windSpeedMs: wind.length ? round1(weightedMedian(wind)!) : null,
        condition: majorityCondition(
          entries.map((e) => ({ source: e.source, condition: e.point.condition })),
          weights
        ),
        confidencePercent: confidenceFromSpread(maxSpread, entries.length, maxPossibleSources),
        contributingSources: entries.map((e) => e.source),
      };
    });

  return {
    location,
    generatedAt: new Date().toISOString(),
    hourly,
    daily,
    sourcesUsed: usable.map((f) => f.source),
    sourceErrors,
  };
}
