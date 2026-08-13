import { describe, expect, it, vi, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { smhiSource } from "../../src/sources/smhi.js";

const fixture = JSON.parse(
  readFileSync(fileURLToPath(new URL("../fixtures/smhi-forecast.json", import.meta.url)), "utf-8")
);

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("smhiSource", () => {
  it("parses SMHI timeSeries parameters into normalized hourly points", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify(fixture), { status: 200 }))
    );

    const result = await smhiSource.fetchForecast({ lat: 59.3293, lon: 18.0686 });

    expect(result.error).toBeUndefined();
    expect(result.hourly).toHaveLength(2);
    expect(result.hourly[0]).toMatchObject({
      temperatureC: 15.8,
      windSpeedMs: 4.1,
      windDirectionDeg: 200,
      humidityPercent: 75,
      pressureHpa: 1011.8,
      precipitationMm: 0.0,
      condition: "partly-cloudy", // Wsymb2 = 3
    });
    expect(result.hourly[1].condition).toBe("rain"); // Wsymb2 = 8
  });

  it("returns a SourceForecast with an error when the HTTP call fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("boom", { status: 503, statusText: "Service Unavailable" }))
    );

    const result = await smhiSource.fetchForecast({ lat: 59.3293, lon: 18.0686 });

    expect(result.error).toMatch(/503/);
    expect(result.hourly).toHaveLength(0);
  });
});
