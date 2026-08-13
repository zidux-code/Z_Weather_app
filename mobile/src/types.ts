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

export type SourceId = "yr" | "smhi" | "klart" | "storm" | "accuweather";

export const SOURCE_LABELS: Record<SourceId, string> = {
  yr: "YR.no",
  smhi: "SMHI",
  klart: "Klart.se",
  storm: "Storm.no",
  accuweather: "AccuWeather",
};

export interface HourPoint {
  time: string;
  temperatureC: number | null;
  precipitationMm: number | null;
  precipitationProbabilityPercent: number | null;
  windSpeedMs: number | null;
  windDirectionDeg: number | null;
  humidityPercent: number | null;
  pressureHpa: number | null;
  condition: SkyCondition;
}

export interface DayPoint {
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
  error?: string;
}

export interface AggregatedHourPoint extends HourPoint {
  temperatureSpreadC: number | null;
  confidencePercent: number;
  contributingSources: SourceId[];
}

export interface AggregatedDayPoint extends DayPoint {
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

export interface ForecastResponse {
  sources: SourceForecast[];
  aggregated: AggregatedForecast;
  cached: boolean;
}

export interface GeocodeResult {
  name: string;
  country: string;
  lat: number;
  lon: number;
}
