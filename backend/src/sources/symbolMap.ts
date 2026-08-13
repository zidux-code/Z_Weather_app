import type { SkyCondition } from "./types.js";

/**
 * Maps a variety of source-specific vocabularies (MET Norway symbol_code,
 * SMHI Wsymb2 codes, generic English condition words scraped from HTML)
 * into the shared SkyCondition set used for cross-source comparison.
 */

const KEYWORD_RULES: Array<[RegExp, SkyCondition]> = [
  [/thunder/i, "thunder"],
  [/sleet/i, "sleet"],
  [/snow/i, "snow"],
  [/heavyrain|rain$|rainshowers|^rain/i, "rain"],
  [/lightrain|drizzle/i, "drizzle"],
  [/fog/i, "fog"],
  [/fair|partlycloudy|partly.?cloudy/i, "partly-cloudy"],
  [/cloudy|overcast/i, "cloudy"],
  [/clear|sunny/i, "clear"],
];

export function conditionFromKeyword(raw: string | null | undefined): SkyCondition {
  if (!raw) return "unknown";
  for (const [pattern, condition] of KEYWORD_RULES) {
    if (pattern.test(raw)) return condition;
  }
  return "unknown";
}

/** SMHI Wsymb2 is a numeric code 1-27. See https://opendata.smhi.se/apidocs/metfcst/parameters.html */
export function conditionFromSmhiWsymb2(code: number | null | undefined): SkyCondition {
  if (code == null) return "unknown";
  if (code === 1) return "clear";
  if (code >= 2 && code <= 3) return "partly-cloudy";
  if (code >= 4 && code <= 6) return "cloudy";
  if (code === 7) return "fog";
  if ([8, 9, 10, 18, 19, 20].includes(code)) return "rain";
  if ([11, 21].includes(code)) return "thunder";
  if ([12, 13, 14, 22, 23, 24].includes(code)) return "sleet";
  if ([15, 16, 17, 25, 26, 27].includes(code)) return "snow";
  return "unknown";
}
