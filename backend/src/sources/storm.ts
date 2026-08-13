import type { GeoQuery, SourceForecast, WeatherSource } from "./types.js";
import { extractEmbeddedJson } from "../lib/embeddedJson.js";

/**
 * Storm.no (previously known as Storm Weather Center) has no public/documented
 * API, so this adapter scrapes the location page's embedded JSON.
 *
 * STATUS: UNVERIFIED. This sandbox's network policy blocks egress to
 * storm.no, so the exact page URL pattern and embedded-JSON shape below are
 * best-effort guesses, not confirmed against the live site. To finish this
 * adapter, follow the same steps documented at the top of src/sources/klart.ts
 * (inspect the live page/network calls in a browser, then update
 * locationUrl() and add real field mapping + a fixture-based test here).
 * Re-check storm.no's robots.txt/terms of service before scraping in
 * production.
 */

function locationUrl(query: GeoQuery): string {
  // Placeholder; needs a real geocoding step to resolve lat/lon -> a
  // storm.no place page, and confirmation of the actual URL pattern.
  return `https://www.storm.no/api/location?lat=${query.lat}&lon=${query.lon}`;
}

export const stormSource: WeatherSource = {
  id: "storm",
  label: "Storm.no",
  hasOfficialApi: false,
  async fetchForecast(query: GeoQuery): Promise<SourceForecast> {
    const base = { source: "storm" as const, fetchedAt: new Date().toISOString(), location: { lat: query.lat, lon: query.lon } };
    try {
      const res = await fetch(locationUrl(query), {
        headers: { "User-Agent": "Mozilla/5.0 (compatible; MultiSourceWeatherApp/0.1)" },
      });
      if (!res.ok) throw new Error(`Storm.no responded ${res.status} ${res.statusText}`);
      const html = await res.text();
      const blobs = extractEmbeddedJson(html);
      if (blobs.length === 0) {
        throw new Error(
          "Storm.no scraper could not find an embedded JSON forecast blob on the page. " +
            "The site's markup may not match what this adapter expects yet — see the " +
            "comment at the top of src/sources/storm.ts for how to finish this adapter."
        );
      }
      throw new Error(
        "Storm.no scraper found embedded JSON but field-mapping is not implemented yet " +
          "(unverified site structure) — see src/sources/storm.ts."
      );
    } catch (err) {
      return { ...base, hourly: [], daily: [], error: err instanceof Error ? err.message : String(err) };
    }
  },
};
