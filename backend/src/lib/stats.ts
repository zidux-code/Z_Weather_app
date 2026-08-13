export interface WeightedValue {
  value: number;
  weight: number;
}

/** Weighted median: robust to a single outlier source, unlike a mean. */
export function weightedMedian(values: WeightedValue[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a.value - b.value);
  const totalWeight = sorted.reduce((sum, v) => sum + v.weight, 0);
  if (totalWeight <= 0) return null;

  let cumulative = 0;
  for (const entry of sorted) {
    cumulative += entry.weight;
    if (cumulative >= totalWeight / 2) return entry.value;
  }
  return sorted[sorted.length - 1].value;
}

export function weightedMean(values: WeightedValue[]): number | null {
  if (values.length === 0) return null;
  const totalWeight = values.reduce((sum, v) => sum + v.weight, 0);
  if (totalWeight <= 0) return null;
  const sum = values.reduce((acc, v) => acc + v.value * v.weight, 0);
  return sum / totalWeight;
}

/** Mean of angles in degrees (e.g. wind direction), handling the 0/360 wraparound. */
export function circularMeanDegrees(values: WeightedValue[]): number | null {
  if (values.length === 0) return null;
  const totalWeight = values.reduce((sum, v) => sum + v.weight, 0);
  if (totalWeight <= 0) return null;
  let sinSum = 0;
  let cosSum = 0;
  for (const { value, weight } of values) {
    const rad = (value * Math.PI) / 180;
    sinSum += Math.sin(rad) * weight;
    cosSum += Math.cos(rad) * weight;
  }
  const meanRad = Math.atan2(sinSum / totalWeight, cosSum / totalWeight);
  const deg = (meanRad * 180) / Math.PI;
  return (deg + 360) % 360;
}

export function spread(values: number[]): number | null {
  if (values.length === 0) return null;
  return Math.max(...values) - Math.min(...values);
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}
