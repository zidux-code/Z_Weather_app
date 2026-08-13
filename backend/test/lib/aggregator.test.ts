import { describe, expect, it } from "vitest";
import { aggregateForecasts } from "../../src/lib/aggregator.js";
import type { SourceForecast } from "../../src/sources/types.js";

function forecast(overrides: Partial<SourceForecast>): SourceForecast {
  return {
    source: "yr",
    fetchedAt: "2026-08-13T06:00:00Z",
    location: { lat: 59.91, lon: 10.75 },
    hourly: [],
    daily: [],
    ...overrides,
  };
}

describe("aggregateForecasts", () => {
  it("takes the weighted median temperature across sources at the same hour", () => {
    const forecasts: SourceForecast[] = [
      forecast({
        source: "yr",
        hourly: [
          {
            time: "2026-08-13T12:00:00Z",
            temperatureC: 18,
            precipitationMm: 0,
            precipitationProbabilityPercent: null,
            windSpeedMs: 3,
            windDirectionDeg: 180,
            humidityPercent: 60,
            pressureHpa: 1010,
            condition: "clear",
          },
        ],
      }),
      forecast({
        source: "smhi",
        hourly: [
          {
            time: "2026-08-13T12:00:00Z",
            temperatureC: 20,
            precipitationMm: 0,
            precipitationProbabilityPercent: null,
            windSpeedMs: 4,
            windDirectionDeg: 190,
            humidityPercent: 55,
            pressureHpa: 1009,
            condition: "clear",
          },
        ],
      }),
      forecast({
        source: "accuweather",
        hourly: [
          {
            time: "2026-08-13T12:00:00Z",
            temperatureC: 22,
            precipitationMm: 0,
            precipitationProbabilityPercent: null,
            windSpeedMs: 5,
            windDirectionDeg: 200,
            humidityPercent: 50,
            pressureHpa: 1008,
            condition: "partly-cloudy",
          },
        ],
      }),
    ];

    const result = aggregateForecasts(forecasts);

    expect(result.hourly).toHaveLength(1);
    const point = result.hourly[0];
    expect(point.temperatureC).toBe(20); // median of 18/20/22
    expect(point.temperatureSpreadC).toBe(4);
    expect(point.contributingSources).toEqual(["yr", "smhi", "accuweather"]);
    expect(point.condition).toBe("clear"); // 2 of 3 sources agree
  });

  it("excludes sources that errored and records the error", () => {
    const forecasts: SourceForecast[] = [
      forecast({
        source: "yr",
        hourly: [
          {
            time: "2026-08-13T12:00:00Z",
            temperatureC: 18,
            precipitationMm: 0,
            precipitationProbabilityPercent: null,
            windSpeedMs: 3,
            windDirectionDeg: 180,
            humidityPercent: 60,
            pressureHpa: 1010,
            condition: "clear",
          },
        ],
      }),
      forecast({ source: "storm", hourly: [], daily: [], error: "Storm.no scraper not implemented yet" }),
    ];

    const result = aggregateForecasts(forecasts);

    expect(result.sourcesUsed).toEqual(["yr"]);
    expect(result.sourceErrors.storm).toBe("Storm.no scraper not implemented yet");
    expect(result.hourly[0].temperatureC).toBe(18);
  });

  it("gives lower confidence when sources disagree more, for the same source count", () => {
    const tightlyAgreeing: SourceForecast[] = [
      forecast({
        source: "yr",
        hourly: [{ time: "2026-08-13T12:00:00Z", temperatureC: 20, precipitationMm: 0, precipitationProbabilityPercent: null, windSpeedMs: 3, windDirectionDeg: 180, humidityPercent: 60, pressureHpa: 1010, condition: "clear" }],
      }),
      forecast({
        source: "smhi",
        hourly: [{ time: "2026-08-13T12:00:00Z", temperatureC: 20.5, precipitationMm: 0, precipitationProbabilityPercent: null, windSpeedMs: 3, windDirectionDeg: 180, humidityPercent: 60, pressureHpa: 1010, condition: "clear" }],
      }),
    ];
    const widelyDisagreeing: SourceForecast[] = [
      forecast({
        source: "yr",
        hourly: [{ time: "2026-08-13T12:00:00Z", temperatureC: 12, precipitationMm: 0, precipitationProbabilityPercent: null, windSpeedMs: 3, windDirectionDeg: 180, humidityPercent: 60, pressureHpa: 1010, condition: "clear" }],
      }),
      forecast({
        source: "smhi",
        hourly: [{ time: "2026-08-13T12:00:00Z", temperatureC: 24, precipitationMm: 0, precipitationProbabilityPercent: null, windSpeedMs: 3, windDirectionDeg: 180, humidityPercent: 60, pressureHpa: 1010, condition: "clear" }],
      }),
    ];

    const tight = aggregateForecasts(tightlyAgreeing).hourly[0].confidencePercent;
    const wide = aggregateForecasts(widelyDisagreeing).hourly[0].confidencePercent;

    expect(tight).toBeGreaterThan(wide);
  });

  it("caps confidence for a single-source hour even without disagreement to compare against", () => {
    const single: SourceForecast[] = [
      forecast({
        source: "yr",
        hourly: [{ time: "2026-08-13T12:00:00Z", temperatureC: 20, precipitationMm: 0, precipitationProbabilityPercent: null, windSpeedMs: 3, windDirectionDeg: 180, humidityPercent: 60, pressureHpa: 1010, condition: "clear" }],
      }),
    ];

    const result = aggregateForecasts(single);
    expect(result.hourly[0].confidencePercent).toBeLessThanOrEqual(60);
  });
});
