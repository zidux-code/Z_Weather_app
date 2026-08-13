import type { GeoQuery, HourPoint, SourceForecast, WeatherSource } from "./types.js";
import { conditionFromSmhiWsymb2 } from "./symbolMap.js";
import { groupHourlyIntoDaily } from "../lib/dailyRollup.js";

/**
 * SMHI (Swedish Meteorological and Hydrological Institute) Open Data API —
 * free, no API key. Covers the Nordic region.
 * Docs: https://opendata.smhi.se/apidocs/metfcst/get-forecast.html
 */

interface SmhiParameter {
  name: string;
  values: number[];
}

interface SmhiTimeSeriesEntry {
  validTime: string;
  parameters: SmhiParameter[];
}

interface SmhiResponse {
  timeSeries: SmhiTimeSeriesEntry[];
}

function paramValue(entry: SmhiTimeSeriesEntry, name: string): number | null {
  const found = entry.parameters.find((p) => p.name === name);
  return found?.values?.[0] ?? null;
}

function toHourPoint(entry: SmhiTimeSeriesEntry): HourPoint {
  return {
    time: entry.validTime,
    temperatureC: paramValue(entry, "t"),
    precipitationMm: paramValue(entry, "pmean"),
    precipitationProbabilityPercent: null, // not provided by pmp3g
    windSpeedMs: paramValue(entry, "ws"),
    windDirectionDeg: paramValue(entry, "wd"),
    humidityPercent: paramValue(entry, "r"),
    pressureHpa: paramValue(entry, "msl"),
    condition: conditionFromSmhiWsymb2(paramValue(entry, "Wsymb2")),
  };
}

export const smhiSource: WeatherSource = {
  id: "smhi",
  label: "SMHI",
  hasOfficialApi: true,
  async fetchForecast(query: GeoQuery): Promise<SourceForecast> {
    const lat = query.lat.toFixed(6);
    const lon = query.lon.toFixed(6);
    const url = `https://opendata-download-metfcst.smhi.se/api/category/pmp3g/version/2/geotype/point/lon/${lon}/lat/${lat}/data.json`;

    try {
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`SMHI API responded ${res.status} ${res.statusText}`);
      }
      const body = (await res.json()) as SmhiResponse;
      const hourly = body.timeSeries.map(toHourPoint);
      return {
        source: "smhi",
        fetchedAt: new Date().toISOString(),
        location: { lat: query.lat, lon: query.lon },
        hourly,
        daily: groupHourlyIntoDaily(hourly),
      };
    } catch (err) {
      return {
        source: "smhi",
        fetchedAt: new Date().toISOString(),
        location: { lat: query.lat, lon: query.lon },
        hourly: [],
        daily: [],
        error: err instanceof Error ? err.message : String(err),
      };
    }
  },
};
