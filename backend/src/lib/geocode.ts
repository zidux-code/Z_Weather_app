/**
 * Turns a free-text place name into coordinates using Open-Meteo's free,
 * key-less geocoding API. This is unrelated to the 5 forecast sources —
 * it just powers the app's location search box.
 * Docs: https://open-meteo.com/en/docs/geocoding-api
 */

export interface GeocodeResult {
  name: string;
  country: string;
  lat: number;
  lon: number;
}

interface OpenMeteoGeocodeResponse {
  results?: Array<{ name: string; country: string; latitude: number; longitude: number }>;
}

export async function geocode(query: string): Promise<GeocodeResult[]> {
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.searchParams.set("name", query);
  url.searchParams.set("count", "8");

  const res = await fetch(url);
  if (!res.ok) throw new Error(`Geocoding API responded ${res.status} ${res.statusText}`);
  const body = (await res.json()) as OpenMeteoGeocodeResponse;
  return (body.results ?? []).map((r) => ({
    name: r.name,
    country: r.country,
    lat: r.latitude,
    lon: r.longitude,
  }));
}
