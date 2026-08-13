import type { GeoQuery, HourPoint, SourceForecast, WeatherSource } from "./types.js";
import { conditionFromKeyword } from "./symbolMap.js";
import { groupHourlyIntoDaily } from "../lib/dailyRollup.js";

/**
 * MET Norway "Locationforecast" API — free, no API key.
 * Docs: https://api.met.no/weatherapi/locationforecast/2.0/documentation
 *
 * MET's terms of service require a descriptive User-Agent identifying the
 * application and a contact (see https://api.met.no/doc/TermsOfService).
 * Set WEATHER_APP_CONTACT (e.g. an email or app URL) so the header is
 * accurate for your deployment.
 */

const ENDPOINT = "https://api.met.no/weatherapi/locationforecast/2.0/compact";

interface MetTimestepDetails {
  air_temperature?: number;
  air_pressure_at_sea_level?: number;
  relative_humidity?: number;
  wind_speed?: number;
  wind_from_direction?: number;
  precipitation_amount?: number;
}

interface MetTimestep {
  time: string;
  data: {
    instant: { details: MetTimestepDetails };
    next_1_hours?: { summary?: { symbol_code?: string }; details?: { precipitation_amount?: number } };
    next_6_hours?: { summary?: { symbol_code?: string }; details?: { precipitation_amount?: number } };
  };
}

interface MetResponse {
  properties: {
    timeseries: MetTimestep[];
  };
}

function userAgent(): string {
  const contact = process.env.WEATHER_APP_CONTACT ?? "unspecified-contact";
  return `MultiSourceWeatherApp/0.1 (${contact})`;
}

function toHourPoint(step: MetTimestep): HourPoint {
  const details = step.data.instant.details;
  const nextHour = step.data.next_1_hours ?? step.data.next_6_hours;
  return {
    time: step.time,
    temperatureC: details.air_temperature ?? null,
    precipitationMm: nextHour?.details?.precipitation_amount ?? null,
    precipitationProbabilityPercent: null, // MET does not expose PoP in this endpoint
    windSpeedMs: details.wind_speed ?? null,
    windDirectionDeg: details.wind_from_direction ?? null,
    humidityPercent: details.relative_humidity ?? null,
    pressureHpa: details.air_pressure_at_sea_level ?? null,
    condition: conditionFromKeyword(nextHour?.summary?.symbol_code),
  };
}

export const yrSource: WeatherSource = {
  id: "yr",
  label: "YR.no",
  hasOfficialApi: true,
  async fetchForecast(query: GeoQuery): Promise<SourceForecast> {
    const url = new URL(ENDPOINT);
    url.searchParams.set("lat", query.lat.toFixed(4));
    url.searchParams.set("lon", query.lon.toFixed(4));

    try {
      const res = await fetch(url, { headers: { "User-Agent": userAgent() } });
      if (!res.ok) {
        throw new Error(`YR API responded ${res.status} ${res.statusText}`);
      }
      const body = (await res.json()) as MetResponse;
      const hourly = body.properties.timeseries.map(toHourPoint);
      return {
        source: "yr",
        fetchedAt: new Date().toISOString(),
        location: { lat: query.lat, lon: query.lon },
        hourly,
        daily: groupHourlyIntoDaily(hourly),
      };
    } catch (err) {
      return {
        source: "yr",
        fetchedAt: new Date().toISOString(),
        location: { lat: query.lat, lon: query.lon },
        hourly: [],
        daily: [],
        error: err instanceof Error ? err.message : String(err),
      };
    }
  },
};
