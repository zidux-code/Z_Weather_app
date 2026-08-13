import type { GeoQuery, SourceForecast, WeatherSource } from "./types.js";
import { extractEmbeddedJson } from "../lib/embeddedJson.js";

/**
 * Klart.se has no public/documented API (it resells Foreca data under its
 * own branding), so this adapter scrapes the location page's embedded JSON.
 *
 * STATUS: UNVERIFIED. This sandbox's network policy blocks egress to
 * klart.se, so the exact page URL pattern and embedded-JSON shape below are
 * best-effort guesses, not confirmed against the live site. To finish this
 * adapter:
 *   1. Open a klart.se location page in a browser with devtools open.
 *   2. Check the page source for a script tag holding forecast JSON
 *      (search for "__NEXT_DATA__" or similar), OR check the Network tab
 *      for an XHR/fetch call returning forecast JSON directly — if one
 *      exists, prefer calling that URL over scraping HTML.
 *   3. Update LOCATION_URL and mapEmbeddedJsonToForecast() below to match
 *      what you find, and add a fixture in test/fixtures/klart.html (or
 *      .json) so the mapping is covered by a unit test.
 * Also re-check klart.se's robots.txt and terms of service before scraping
 * in production — this implementation does not attempt to bypass any
 * access controls, but scraping can still violate a site's ToS even when
 * technically possible.
 */

function locationUrl(query: GeoQuery): string {
  // Placeholder pattern; klart.se location URLs are typically
  // "/{country}/{place-slug}-{id}/" and need a real place lookup, not raw
  // lat/lon. A geocoding step to resolve query -> klart.se place slug is
  // still needed here.
  return `https://www.klart.se/api/place?lat=${query.lat}&lon=${query.lon}`;
}

export const klartSource: WeatherSource = {
  id: "klart",
  label: "Klart.se",
  hasOfficialApi: false,
  async fetchForecast(query: GeoQuery): Promise<SourceForecast> {
    const base = { source: "klart" as const, fetchedAt: new Date().toISOString(), location: { lat: query.lat, lon: query.lon } };
    try {
      const res = await fetch(locationUrl(query), {
        headers: { "User-Agent": "Mozilla/5.0 (compatible; MultiSourceWeatherApp/0.1)" },
      });
      if (!res.ok) throw new Error(`Klart.se responded ${res.status} ${res.statusText}`);
      const html = await res.text();
      const blobs = extractEmbeddedJson(html);
      if (blobs.length === 0) {
        throw new Error(
          "Klart.se scraper could not find an embedded JSON forecast blob on the page. " +
            "The site's markup may not match what this adapter expects yet — see the " +
            "comment at the top of src/sources/klart.ts for how to finish this adapter."
        );
      }
      // Mapping from the extracted blob(s) to hourly/daily points is not yet
      // implemented because the real shape hasn't been confirmed (see above).
      throw new Error(
        "Klart.se scraper found embedded JSON but field-mapping is not implemented yet " +
          "(unverified site structure) — see src/sources/klart.ts."
      );
    } catch (err) {
      return { ...base, hourly: [], daily: [], error: err instanceof Error ? err.message : String(err) };
    }
  },
};
