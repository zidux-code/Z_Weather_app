import { Router } from "express";
import NodeCache from "node-cache";
import { z } from "zod";
import { allSources } from "../sources/index.js";
import { aggregateForecasts } from "../lib/aggregator.js";
import type { SourceForecast } from "../sources/types.js";

const router = Router();

// Forecasts don't change meaningfully faster than this, and it keeps us
// well within every source's fair-use expectations.
const CACHE_TTL_SECONDS = 10 * 60;
const cache = new NodeCache({ stdTTL: CACHE_TTL_SECONDS });

const querySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
});

function cacheKey(lat: number, lon: number): string {
  // Round to ~1km precision so nearby requests share a cache entry.
  return `${lat.toFixed(2)},${lon.toFixed(2)}`;
}

router.get("/forecast", async (req, res) => {
  const parsed = querySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "lat and lon query parameters are required numbers", details: parsed.error.issues });
    return;
  }
  const { lat, lon } = parsed.data;
  const key = cacheKey(lat, lon);

  const cached = cache.get<{ sources: SourceForecast[]; aggregated: ReturnType<typeof aggregateForecasts> }>(key);
  if (cached) {
    res.json({ ...cached, cached: true });
    return;
  }

  const sources = await Promise.all(allSources.map((source) => source.fetchForecast({ lat, lon })));
  const aggregated = aggregateForecasts(sources);
  const payload = { sources, aggregated };
  cache.set(key, payload);
  res.json({ ...payload, cached: false });
});

export default router;
