import type { SkyCondition } from "./types";

const EMOJI: Record<SkyCondition, string> = {
  clear: "☀️",
  "partly-cloudy": "⛅",
  cloudy: "☁️",
  fog: "🌫️",
  drizzle: "🌦️",
  rain: "🌧️",
  sleet: "🌨️",
  snow: "❄️",
  thunder: "⛈️",
  unknown: "❓",
};

const LABEL: Record<SkyCondition, string> = {
  clear: "Clear",
  "partly-cloudy": "Partly cloudy",
  cloudy: "Cloudy",
  fog: "Fog",
  drizzle: "Drizzle",
  rain: "Rain",
  sleet: "Sleet",
  snow: "Snow",
  thunder: "Thunder",
  unknown: "Unknown",
};

export function conditionEmoji(condition: SkyCondition): string {
  return EMOJI[condition];
}

export function conditionLabel(condition: SkyCondition): string {
  return LABEL[condition];
}
