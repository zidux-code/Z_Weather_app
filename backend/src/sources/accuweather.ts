import type { DayPoint, GeoQuery, HourPoint, SourceForecast, WeatherSource } from "./types.js";
import { conditionFromKeyword } from "./symbolMap.js";

/**
 * AccuWeather API — requires a paid/registered API key (free trial is
 * capped, ~50 calls/day). Set ACCUWEATHER_API_KEY in the environment.
 * Docs: https://developer.accuweather.com/apis
 *
 * The free/trial tier only exposes a 12-hour hourly forecast (not a full
 * multi-day hourly series like the other sources), so AccuWeather's hourly
 * array will be shorter than YR/SMHI's for lower-tier keys.
 */

const BASE_URL = "http://dataservice.accuweather.com";

interface GeopositionSearchResponse {
  Key: string;
}

interface HourlyForecastEntry {
  DateTime: string;
  Temperature: { Value: number; Unit: string };
  PrecipitationProbability?: number;
  Wind?: { Speed?: { Value: number }; Direction?: { Degrees: number } };
  RelativeHumidity?: number;
  IconPhrase?: string;
}

interface DailyForecastEntry {
  Date: string;
  Temperature: { Minimum: { Value: number }; Maximum: { Value: number } };
  Day?: { IconPhrase?: string; PrecipitationProbability?: number };
}

interface DailyForecastResponse {
  DailyForecasts: DailyForecastEntry[];
}

async function lookupLocationKey(apiKey: string, query: GeoQuery): Promise<string> {
  const url = new URL(`${BASE_URL}/locations/v1/cities/geoposition/search`);
  url.searchParams.set("apikey", apiKey);
  url.searchParams.set("q", `${query.lat},${query.lon}`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`AccuWeather location lookup responded ${res.status}`);
  const body = (await res.json()) as GeopositionSearchResponse;
  if (!body.Key) throw new Error("AccuWeather location lookup returned no location key");
  return body.Key;
}

async function fetchHourly(apiKey: string, locationKey: string): Promise<HourPoint[]> {
  const url = new URL(`${BASE_URL}/forecasts/v1/hourly/12hour/${locationKey}`);
  url.searchParams.set("apikey", apiKey);
  url.searchParams.set("metric", "true");
  url.searchParams.set("details", "true");
  const res = await fetch(url);
  if (!res.ok) throw new Error(`AccuWeather hourly forecast responded ${res.status}`);
  const entries = (await res.json()) as HourlyForecastEntry[];
  return entries.map((e) => ({
    time: new Date(e.DateTime).toISOString(),
    temperatureC: e.Temperature?.Value ?? null,
    precipitationMm: null, // not provided directly; PrecipitationProbability is used instead
    precipitationProbabilityPercent: e.PrecipitationProbability ?? null,
    windSpeedMs: e.Wind?.Speed?.Value != null ? kmhToMs(e.Wind.Speed.Value) : null,
    windDirectionDeg: e.Wind?.Direction?.Degrees ?? null,
    humidityPercent: e.RelativeHumidity ?? null,
    pressureHpa: null,
    condition: conditionFromKeyword(e.IconPhrase),
  }));
}

async function fetchDaily(apiKey: string, locationKey: string): Promise<DayPoint[]> {
  const url = new URL(`${BASE_URL}/forecasts/v1/daily/5day/${locationKey}`);
  url.searchParams.set("apikey", apiKey);
  url.searchParams.set("metric", "true");
  const res = await fetch(url);
  if (!res.ok) throw new Error(`AccuWeather daily forecast responded ${res.status}`);
  const body = (await res.json()) as DailyForecastResponse;
  return body.DailyForecasts.map((e) => ({
    date: new Date(e.Date).toISOString().slice(0, 10),
    temperatureMinC: e.Temperature?.Minimum?.Value ?? null,
    temperatureMaxC: e.Temperature?.Maximum?.Value ?? null,
    precipitationMm: null,
    windSpeedMs: null,
    condition: conditionFromKeyword(e.Day?.IconPhrase),
  }));
}

function kmhToMs(kmh: number): number {
  return Math.round((kmh / 3.6) * 10) / 10;
}

export const accuweatherSource: WeatherSource = {
  id: "accuweather",
  label: "AccuWeather",
  hasOfficialApi: true,
  async fetchForecast(query: GeoQuery): Promise<SourceForecast> {
    const apiKey = process.env.ACCUWEATHER_API_KEY;
    const base = { source: "accuweather" as const, fetchedAt: new Date().toISOString(), location: { lat: query.lat, lon: query.lon } };
    if (!apiKey) {
      return { ...base, hourly: [], daily: [], error: "ACCUWEATHER_API_KEY is not configured" };
    }
    try {
      const locationKey = await lookupLocationKey(apiKey, query);
      const [hourly, daily] = await Promise.all([fetchHourly(apiKey, locationKey), fetchDaily(apiKey, locationKey)]);
      return { ...base, hourly, daily };
    } catch (err) {
      return { ...base, hourly: [], daily: [], error: err instanceof Error ? err.message : String(err) };
    }
  },
};
