import { describe, expect, it, vi, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { yrSource } from "../../src/sources/yr.js";

const fixture = JSON.parse(
  readFileSync(fileURLToPath(new URL("../fixtures/met-locationforecast.json", import.meta.url)), "utf-8")
);

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("yrSource", () => {
  it("parses MET locationforecast timeseries into normalized hourly points", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify(fixture), { status: 200 }))
    );

    const result = await yrSource.fetchForecast({ lat: 59.91, lon: 10.75 });

    expect(result.error).toBeUndefined();
    expect(result.hourly).toHaveLength(2);
    expect(result.hourly[0]).toMatchObject({
      time: "2026-08-13T07:00:00Z",
      temperatureC: 16.2,
      precipitationMm: 0.0,
      windSpeedMs: 3.4,
      windDirectionDeg: 210,
      humidityPercent: 72,
      pressureHpa: 1012.3,
      condition: "partly-cloudy",
    });
    expect(result.hourly[1].condition).toBe("cloudy");
    expect(result.daily).toHaveLength(1);
    expect(result.daily[0].temperatureMinC).toBe(16.2);
    expect(result.daily[0].temperatureMaxC).toBe(17.5);
  });

  it("returns a SourceForecast with an error when the HTTP call fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("boom", { status: 500, statusText: "Internal Server Error" }))
    );

    const result = await yrSource.fetchForecast({ lat: 59.91, lon: 10.75 });

    expect(result.error).toMatch(/500/);
    expect(result.hourly).toHaveLength(0);
  });
});
