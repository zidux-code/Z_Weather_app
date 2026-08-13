import * as cheerio from "cheerio";

/**
 * Modern Nordic weather sites (Klart.se, Storm.no) render forecasts client-side
 * from a JSON blob embedded in the initial HTML (typical of Next.js/Nuxt apps),
 * rather than exposing a documented public API. This helper extracts that blob
 * generically so a per-site mapping function can pull the fields it needs out
 * of the resulting object.
 *
 * This only works if the site does server-side rendering with embedded state;
 * a pure client-side-fetched SPA would need a headless browser instead, which
 * this backend does not run.
 */
export function extractEmbeddedJson(html: string): unknown[] {
  const $ = cheerio.load(html);
  const candidates: unknown[] = [];

  const nextData = $("script#__NEXT_DATA__").first().text();
  if (nextData) {
    tryPush(candidates, nextData);
  }

  $("script").each((_, el) => {
    const contents = $(el).contents().text();
    const match = contents.match(/window\.__NUXT__\s*=\s*(\{.*\});?\s*$/s) ?? contents.match(/window\.__INITIAL_STATE__\s*=\s*(\{.*\});?\s*$/s);
    if (match) tryPush(candidates, match[1]);
  });

  $('script[type="application/ld+json"]').each((_, el) => {
    tryPush(candidates, $(el).text());
  });

  return candidates;
}

function tryPush(target: unknown[], raw: string): void {
  try {
    target.push(JSON.parse(raw));
  } catch {
    // Not valid JSON (or not the blob we expected) — ignore.
  }
}
