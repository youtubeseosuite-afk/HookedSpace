// src/lib/catch-weather.ts
// NY FIL. Vejret på en fangst: et øjebliksbillede fra DMI for den valgte vejrplads på fangsttidspunktet.
// Gemmes i posts.catch_weather. Typen og visningsteksterne bruges både på serveren og i opslagskortet.

import SunCalc from "suncalc";
import { compass, getSea, getWeather } from "@/lib/dmi";
import type { FishingSpot } from "@/lib/fishing-spots";

export type CatchWeather = {
  time: string; // DMI-tidspunktet, der blev brugt (ISO)
  airTemp: number | null;
  windSpeed: number | null;
  windGust: number | null;
  windDir: number | null;
  pressure: number | null;
  pressureTrend: number | null; // hPa ændring de foregående 3 timer (eller de næste, hvis ikke kendt)
  cloud: number | null;
  waterLevel: number | null;
  waterTemp: number | null;
  currentSpeed: number | null;
  currentDir: number | null;
  moonPhase: number;
  moonLight: number;
  light: "dag" | "skumring" | "mørke";
};

const MAX_DIFF = 2 * 3600_000; // højst 2 timer mellem fangst og DMI-tidspunkt

function nearest<T extends { time: string }>(rows: T[] | null | undefined, at: number) {
  let best = -1;
  let diff = Infinity;
  (rows ?? []).forEach((r, i) => {
    const d = Math.abs(Date.parse(r.time) - at);
    if (d < diff) {
      diff = d;
      best = i;
    }
  });
  return diff <= MAX_DIFF ? best : -1;
}

export async function buildCatchWeather(spot: FishingSpot, at: Date): Promise<CatchWeather | null> {
  const [wx, sea] = await Promise.all([getWeather(spot.lat, spot.lon), getSea(spot.seaLat ?? spot.lat, spot.seaLon ?? spot.lon, spot.sea)]);
  const t = at.getTime();
  const wi = nearest(wx, t);
  const si = nearest(sea?.hours, t);
  if (wi < 0 && si < 0) return null;

  const w = wi >= 0 && wx ? wx[wi] : null;
  const s = si >= 0 && sea ? sea.hours[si] : null;

  let pressureTrend: number | null = null;
  if (w?.pressure != null && wx) {
    const before = wx[wi - 3]?.pressure;
    const after = wx[wi + 3]?.pressure;
    if (before != null) pressureTrend = w.pressure - before;
    else if (after != null) pressureTrend = after - w.pressure;
  }

  const moon = SunCalc.getMoonIllumination(at);
  const sunAlt = (SunCalc.getPosition(at, spot.lat, spot.lon).altitude * 180) / Math.PI;

  return {
    time: (w ?? s)!.time,
    airTemp: w?.airTemp ?? null,
    windSpeed: w?.windSpeed ?? null,
    windGust: w?.windGust ?? null,
    windDir: w?.windDir ?? null,
    pressure: w?.pressure ?? null,
    pressureTrend,
    cloud: w?.cloud ?? null,
    waterLevel: s?.waterLevel ?? null,
    waterTemp: s?.waterTemp ?? null,
    currentSpeed: s?.currentSpeed ?? null,
    currentDir: s?.currentDir ?? null,
    moonPhase: Math.round(moon.phase * 100) / 100,
    moonLight: Math.round(moon.fraction * 100),
    light: sunAlt > 0 ? "dag" : sunAlt > -6 ? "skumring" : "mørke",
  };
}

export function moonName(phase: number) {
  if (phase < 0.03 || phase > 0.97) return "Nymåne";
  if (phase < 0.22) return "Tiltagende måne";
  if (phase < 0.28) return "Første kvarter";
  if (phase < 0.47) return "Tiltagende måne";
  if (phase < 0.53) return "Fuldmåne";
  if (phase < 0.72) return "Aftagende måne";
  if (phase < 0.78) return "Sidste kvarter";
  return "Aftagende måne";
}

// Korte tekster til opslagskortet, fx ["6 °C", "SV 7 m/s", "1012 hPa ↓", "Vand 8 °C", "+12 cm", "Nymåne"]
export function catchWeatherChips(w: CatchWeather) {
  const n = (x: number, d = 0) => x.toFixed(d).replace(".", ",");
  const chips: string[] = [];
  if (w.airTemp != null) chips.push(`${n(w.airTemp)} °C`);
  if (w.windSpeed != null) chips.push(`${compass(w.windDir)} ${n(w.windSpeed)} m/s`.trim());
  if (w.pressure != null)
    chips.push(`${w.pressure} hPa${w.pressureTrend == null ? "" : w.pressureTrend >= 1 ? " ↑" : w.pressureTrend <= -1 ? " ↓" : " →"}`);
  if (w.waterTemp != null) chips.push(`Vand ${n(w.waterTemp, 1)} °C`);
  if (w.waterLevel != null) chips.push(`Vandstand ${w.waterLevel > 0 ? "+" : ""}${w.waterLevel} cm`);
  if (w.currentSpeed != null) chips.push(`Strøm ${w.currentSpeed} cm/s`);
  chips.push(moonName(w.moonPhase));
  if (w.light !== "dag") chips.push(w.light === "mørke" ? "I mørke" : "I skumring");
  return chips;
}
