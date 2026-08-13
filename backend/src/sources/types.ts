/** Common condition categories every source's raw symbol/code is mapped into. */
export type SkyCondition =
  | "clear"
  | "partly-cloudy"
  | "cloudy"
  | "fog"
  | "drizzle"
  | "rain"
  | "sleet"
  | "snow"
  | "thunder"
  | "unknown";

export interface HourPoint {
  /** ISO 8601 timestamp, UTC. */
  time: string;
  temperatureC: number | null;
  precipitationMm: number | null;
  /** 0-100, when the source reports it. */
  precipitationProbabilityPercent: number | null;
  windSpeedMs: number | null;
  windDirectionDeg: number | null;
  humidityPercent: number | null;
  pressureHpa: number | null;
  condition: SkyCondition;
}

export interface DayPoint {
  /** ISO 8601 date, e.g. 2026-08-14. */
  date: string;
  temperatureMinC: number | null;
  temperatureMaxC: number | null;
  precipitationMm: number | null;
  windSpeedMs: number | null;
  condition: SkyCondition;
}

export interface SourceForecast {
  source: SourceId;
  fetchedAt: string;
  location: { lat: number; lon: number };
  hourly: HourPoint[];
  daily: DayPoint[];
  /** Set when the source could not be fetched/parsed; hourly/daily will be empty. */
  error?: string;
}

export const SOURCE_IDS = ["yr", "smhi", "klart", "storm", "accuweather"] as const;
export type SourceId = (typeof SOURCE_IDS)[number];

export interface GeoQuery {
  lat: number;
  lon: number;
  /** Optional place name, useful for scraper adapters that key off a location slug/page. */
  name?: string;
}

export interface WeatherSource {
  id: SourceId;
  /** Human-readable label for UI. */
  label: string;
  /** True for sources backed by an official documented API; false for HTML scrapers. */
  hasOfficialApi: boolean;
  fetchForecast(query: GeoQuery): Promise<SourceForecast>;
}
