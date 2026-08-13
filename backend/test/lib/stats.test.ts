import { describe, expect, it } from "vitest";
import { circularMeanDegrees, weightedMean, weightedMedian } from "../../src/lib/stats.js";

describe("weightedMedian", () => {
  it("returns the middle value for equally-weighted odd-length input", () => {
    const result = weightedMedian([
      { value: 10, weight: 1 },
      { value: 20, weight: 1 },
      { value: 30, weight: 1 },
    ]);
    expect(result).toBe(20);
  });

  it("is pulled toward a heavily-weighted value", () => {
    const result = weightedMedian([
      { value: 10, weight: 1 },
      { value: 20, weight: 10 },
      { value: 30, weight: 1 },
    ]);
    expect(result).toBe(20);
  });

  it("returns null for empty input", () => {
    expect(weightedMedian([])).toBeNull();
  });
});

describe("weightedMean", () => {
  it("computes a straightforward weighted average", () => {
    const result = weightedMean([
      { value: 10, weight: 1 },
      { value: 20, weight: 1 },
    ]);
    expect(result).toBe(15);
  });
});

describe("circularMeanDegrees", () => {
  it("averages angles that straddle the 0/360 wraparound correctly", () => {
    const result = circularMeanDegrees([
      { value: 350, weight: 1 },
      { value: 10, weight: 1 },
    ]);
    expect(result).not.toBeNull();
    expect(result! < 5 || result! > 355).toBe(true);
  });

  it("matches a plain average when nowhere near the wraparound", () => {
    const result = circularMeanDegrees([
      { value: 90, weight: 1 },
      { value: 100, weight: 1 },
    ]);
    expect(result).toBeCloseTo(95, 0);
  });
});
