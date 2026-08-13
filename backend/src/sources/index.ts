import { yrSource } from "./yr.js";
import { smhiSource } from "./smhi.js";
import { accuweatherSource } from "./accuweather.js";
import { klartSource } from "./klart.js";
import { stormSource } from "./storm.js";
import type { WeatherSource } from "./types.js";

export const allSources: WeatherSource[] = [yrSource, smhiSource, accuweatherSource, klartSource, stormSource];

export { yrSource, smhiSource, accuweatherSource, klartSource, stormSource };
