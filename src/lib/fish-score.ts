// src/lib/fish-score.ts
// NY FIL. Fiskescore 0-100 pr. art ud fra DMI-vejret. Enkle tommelfingerregler fra kystfiskeriet, ikke videnskab.
// Bruges på /vejr/[spot]: "lige nu" og bedste time pr. dag.

import SunCalc from "suncalc";
import type { SeaHour, WeatherHour } from "@/lib/dmi";

export type ScoreSpecies = "havoerred" | "hornfisk" | "torsk";
export const SCORE_SPECIES: { key: ScoreSpecies; name: string }[] = [
  { key: "havoerred", name: "Havørred" },
  { key: "hornfisk", name: "Hornfisk" },
  { key: "torsk", name: "Torsk" },
];

export type ScoreInput = { time: string; w: WeatherHour | null; s: SeaHour | null; pressureTrend: number | null; lat: number; lon: number };

const clamp = (x: number) => Math.max(0, Math.min(100, Math.round(x)));
// 1 inden for [lo, hi], falder lineært til 0 over "soft" udenfor
const band = (x: number | null, lo: number, hi: number, soft: number) =>
  x === null ? 0.5 : x >= lo && x <= hi ? 1 : Math.max(0, 1 - (x < lo ? lo - x : x - hi) / soft);

function light(time: string, lat: number, lon: number) {
  const alt = (SunCalc.getPosition(new Date(time), lat, lon).altitude * 180) / Math.PI;
  return alt > 8 ? "dag" : alt > -8 ? "skumring" : "mørke";
}

export function fishScore(sp: ScoreSpecies, i: ScoreInput) {
  const { w, s } = i;
  const water = s?.waterTemp ?? null;
  const wind = w?.windSpeed ?? null;
  const current = s?.currentSpeed ?? null;
  const cloud = w?.cloud ?? null;
  const trend = i.pressureTrend;
  const l = light(i.time, i.lat, i.lon);
  const month = new Date(i.time).getUTCMonth() + 1;

  if (sp === "havoerred") {
    return clamp(
      30 * band(water, 5, 13, 5) +
        25 * band(wind, 3, 8, 5) +
        15 * band(current, 5, 40, 10) +
        10 * (cloud === null ? 0.5 : cloud) +
        10 * (trend === null ? 0.5 : trend <= -1 ? 1 : trend < 1 ? 0.7 : 0.4) +
        10 * (l === "skumring" ? 1 : l === "dag" ? 0.6 : 0.5),
    );
  }
  if (sp === "hornfisk") {
    const season = month >= 4 && month <= 6 ? 1 : month === 7 || month === 3 ? 0.4 : 0;
    return clamp(
      season *
        (35 * band(water, 11, 17, 4) +
          25 * band(wind, 1, 6, 4) +
          20 * (l === "dag" ? 1 : l === "skumring" ? 0.5 : 0) +
          10 * (cloud === null ? 0.5 : 1 - cloud) +
          10 * band(current, 3, 40, 10)),
    );
  }
  // torsk
  return clamp(
    30 * band(water, 2, 10, 5) +
      25 * (l === "mørke" ? 1 : l === "skumring" ? 0.8 : 0.4) +
      20 * band(wind, 3, 10, 5) +
      15 * band(current, 5, 50, 15) +
      10 * (trend === null ? 0.5 : Math.abs(trend) < 2 ? 1 : 0.5),
  );
}

export function scoreLabel(x: number) {
  return x >= 75 ? "Rigtig godt" : x >= 55 ? "Godt" : x >= 35 ? "Middel" : "Svært";
}

// Slår vejr og hav sammen time for time og finder den bedste time i et tidsrum (bruges af morgen-alarmen)
export function bestHour(sp: ScoreSpecies, wx: WeatherHour[], sea: SeaHour[], lat: number, lon: number, from: number, to: number) {
  const seaBy = new Map(sea.map((r) => [new Date(r.time).toISOString(), r]));
  let best: { time: string; score: number } | null = null;
  wx.forEach((w, i) => {
    const t = Date.parse(w.time);
    if (t < from || t > to) return;
    const before = wx[i - 3]?.pressure;
    const trend = w.pressure != null && before != null ? w.pressure - before : null;
    const score = fishScore(sp, { time: w.time, w, s: seaBy.get(new Date(t).toISOString()) ?? null, pressureTrend: trend, lat, lon });
    if (!best || score > best.score) best = { time: w.time, score };
  });
  return best as { time: string; score: number } | null;
}
