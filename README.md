# Z_Weather_app

A mobile weather app that pulls forecasts from multiple sources, compares them, and presents a consensus "best forecast" with a confidence score based on how much the sources agree.

## Architecture

```
backend/   Node.js + TypeScript + Express aggregation API
mobile/    Expo (React Native + TypeScript) app
```

The mobile app never talks to weather sources directly — it calls the backend, which fetches every source in parallel, normalizes each into a common schema, and computes a weighted-median consensus per hour/day. This keeps API keys server-side and makes it possible to cache and rate-limit source calls.

## Data sources

| Source | Access | Status |
|---|---|---|
| [YR.no](https://www.yr.no) (MET Norway) | Free public API, no key | Implemented and unit-tested |
| [SMHI.se](https://www.smhi.se) | Free public API, no key | Implemented and unit-tested |
| [AccuWeather](https://developer.accuweather.com) | Paid/key-gated API (free trial is ~50-500 calls/day, then paid plans) | Implemented against the documented API; needs `ACCUWEATHER_API_KEY` |
| [Klart.se](https://www.klart.se) | **No public API** — resells Foreca data | Scaffolded scraper, **not finished** (see below) |
| [Storm.no](https://www.storm.no) | **No public API** | Scaffolded scraper, **not finished** (see below) |

### Why Klart.se and Storm.no aren't finished

Neither site publishes a documented API, so getting their forecasts means scraping their web pages — and this project was built in a sandboxed environment whose network policy blocks all outbound requests except a short allowlist (npm, GitHub, etc.). That means the scraper code in `backend/src/sources/klart.ts` and `backend/src/sources/storm.ts` could not be tested or even used to inspect the sites' real HTML/JSON structure.

Both files are structured and ready to finish, and fail loudly with a clear error (rather than silently returning wrong data) until someone completes them. To finish either one:

1. Open the site's location page in a browser with devtools open.
2. Check the page source for embedded JSON (search for `__NEXT_DATA__` or similar — `backend/src/lib/embeddedJson.ts` already extracts these generically), or check the Network tab for an internal XHR/fetch call that returns forecast JSON directly (preferred if it exists — call that instead of scraping HTML).
3. Update `locationUrl()` and add the actual field-mapping logic in the adapter.
4. Add a fixture (`backend/test/fixtures/klart.json` or `.html`) and a test mirroring `backend/test/sources/yr.test.ts`.
5. Re-check the site's `robots.txt` and terms of service before scraping in production — this is worth doing regardless of technical feasibility.

Until then, the app runs fine with 3 sources (YR, SMHI, AccuWeather); the aggregator and UI already handle a source being unavailable (its forecast is just excluded, and it's called out in the UI's "unavailable sources" line).

## Consensus algorithm

For each hour (sources are aligned by truncating timestamps to the hour) and each day:

- **Temperature, precipitation, wind speed**: weighted median across sources (robust to one outlier source, unlike a mean).
- **Wind direction**: circular weighted mean (handles the 0°/360° wraparound correctly).
- **Condition** (clear/cloudy/rain/etc.): weighted majority vote.
- **Confidence score (0-100%)**: blends how tightly sources agree (small spread in temperature = high confidence) with how many sources contributed data for that hour. A single-source hour is capped at 55% confidence since there's nothing to cross-check it against.

Per-source weights default to 1.0 (0.9 for AccuWeather, 0.8 for the scrapers once finished) and can be overridden — see `backend/src/lib/aggregator.ts`.

## Running locally

### Backend

```bash
cd backend
cp .env.example .env   # fill in ACCUWEATHER_API_KEY and WEATHER_APP_CONTACT
npm install
npm run dev             # starts on http://localhost:3000
npm test                # unit tests (fixture-based, no network needed)
```

Endpoints:
- `GET /api/geocode?q=Oslo` — place search (via Open-Meteo's free geocoding API)
- `GET /api/forecast?lat=59.91&lon=10.75` — per-source + aggregated forecast

### Mobile app

```bash
cd mobile
cp .env.example .env   # point EXPO_PUBLIC_API_BASE_URL at your backend
npm install
npm run typecheck
npm start                # opens Expo dev tools; scan the QR code with Expo Go, or press i/a for a simulator
```

## Known limitations / next steps

- Klart.se and Storm.no adapters are unfinished (see above) — needs someone with real network access to the sites.
- AccuWeather's free tier only returns a 12-hour hourly forecast (not multi-day hourly like YR/SMHI); a paid plan is needed for longer hourly coverage.
- No persistence/accounts yet — location search is stateless, nothing is saved between app launches.
- No automated end-to-end test of the mobile UI (it hasn't been run in a simulator/device in this environment); typecheck + backend unit tests are the current safety net.
