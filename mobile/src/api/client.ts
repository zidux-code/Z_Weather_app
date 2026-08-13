import type { ForecastResponse, GeocodeResult } from "../types";

// Set EXPO_PUBLIC_API_BASE_URL in a .env file (see mobile/.env.example) to
// point at your running backend. Defaults to the standard local dev port.
const BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL ?? "http://localhost:3000";

export async function searchLocations(query: string): Promise<GeocodeResult[]> {
  const url = `${BASE_URL}/api/geocode?q=${encodeURIComponent(query)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Geocode request failed (${res.status})`);
  const body = (await res.json()) as { results: GeocodeResult[] };
  return body.results;
}

export async function getForecast(lat: number, lon: number): Promise<ForecastResponse> {
  const url = `${BASE_URL}/api/forecast?lat=${lat}&lon=${lon}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Forecast request failed (${res.status})`);
  return (await res.json()) as ForecastResponse;
}
