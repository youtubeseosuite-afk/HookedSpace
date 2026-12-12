// src/lib/dmi.ts
// NY FIL. Henter vejr- og havprognoser fra DMI's frie data (Forecast EDR API, ingen nøgle, licens CC BY 4.0).
//   * HARMONIE (harmonie_dini_sf): luft, vind, vindstød, lufttryk, nedbør og skydække – ca. 2,5 døgn frem.
//   * DKSS (stormflodsmodellen): vandstand, strøm og vandtemperatur – 5 døgn frem.
// Svarene gemmes i Next's datacache i en time, så DMI kun spørges én gang i timen pr. plads.
// DMI kan være langsom, så alle kald har en tidsgrænse, og siden viser det, der kom, hvis et kald fejler.

import type { SeaModel } from "@/lib/fishing-spots";

const BASE = "https://opendataapi.dmi.dk/v1/forecastedr/collections";
const REVALIDATE = 3600;
const TIMEOUT = 20_000;

export type WeatherHour = {
  time: string; // ISO (UTC)
  airTemp: number | null; // °C
  windSpeed: number | null; // m/s
  windGust: number | null; // m/s
  windDir: number | null; // grader, hvor vinden kommer FRA
  pressure: number | null; // hPa
  precip: number | null; // mm i timen
  cloud: number | null; // 0-1
};

export type SeaHour = {
  time: string;
  waterLevel: number | null; // cm i forhold til middelvandstand
  waterTemp: number | null; // °C
  currentSpeed: number | null; // cm/s
  currentDir: number | null; // grader, hvor strømmen løber HEN
};

type Feature = { properties: Record<string, number | string | null> };

async function edr(collection: string, lon: number, lat: number, params: string[], fresh = false) {
  const url =
    `${BASE}/${collection}/position?coords=POINT(${lon.toFixed(3)}%20${lat.toFixed(3)})` +
    `&crs=crs84&parameter-name=${params.join(",")}&f=GeoJSON`;
  // To forsøg: DMI svarer af og til ikke første gang. 4xx (fx en afvist parameter) prøves ikke igen.
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetch(url, {
        ...(fresh ? { cache: "no-store" as const } : { next: { revalidate: REVALIDATE } }),
        signal: AbortSignal.timeout(TIMEOUT),
      });
      if (res.status >= 400 && res.status < 500) return null;
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as { features?: Feature[] };
      return json.features ?? null;
    } catch (e) {
      console.error("DMI", collection, `forsøg ${attempt}`, e instanceof Error ? e.message : e);
    }
  }
  return null;
}

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const round = (v: number | null, d = 1) => (v === null ? null : Math.round(v * 10 ** d) / 10 ** d);

export async function getWeather(lat: number, lon: number): Promise<WeatherHour[] | null> {
  // Lufttryk hentes for sig: DMI afviser det af og til, og så må resten ikke fejle med
  const WX = ["temperature-2m", "wind-speed-10m", "wind-dir-10m", "gust-wind-speed-10m", "total-precipitation", "fraction-of-cloud-cover"];
  let [features, pressureFeatures] = await Promise.all([
    edr("harmonie_dini_sf", lon, lat, WX),
    edr("harmonie_dini_sf", lon, lat, ["pressure-sealevel"]),
  ]);
  // DMI svarer af og til med en næsten tom prognose (fx midt i en ny modelkørsel). Den må ikke
  // blive hængende i cachen en hel time, så hentes den igen uden cache.
  const thin = (fs: Feature[] | null, key: string) =>
    !fs?.length || fs.filter((f) => num(f.properties[key]) !== null).length < fs.length * 0.8;
  if (thin(features, "temperature-2m")) features = (await edr("harmonie_dini_sf", lon, lat, WX, true)) ?? features;
  if (thin(pressureFeatures, "pressure-sealevel"))
    pressureFeatures = (await edr("harmonie_dini_sf", lon, lat, ["pressure-sealevel"], true)) ?? pressureFeatures;
  if (!features?.length) return null;
  const pressureBy = new Map((pressureFeatures ?? []).map((f) => [String(f.properties.step), num(f.properties["pressure-sealevel"])]));

  let prevAcc: number | null = null;
  return features.map((f) => {
    const p = f.properties;
    const k = num(p["temperature-2m"]);
    const pa = pressureBy.get(String(p.step)) ?? null;
    // total-precipitation er samlet nedbør siden kørslens start: timens nedbør er forskellen
    const acc = num(p["total-precipitation"]);
    let precip: number | null = null;
    if (acc !== null) {
      precip = prevAcc === null ? 0 : Math.max(0, acc - prevAcc);
      prevAcc = acc;
    }
    return {
      time: String(p.step),
      airTemp: round(k === null ? null : k - 273.15),
      windSpeed: round(num(p["wind-speed-10m"])),
      windGust: round(num(p["gust-wind-speed-10m"])),
      windDir: round(num(p["wind-dir-10m"]), 0),
      pressure: round(pa === null ? null : pa / 100, 0),
      precip: round(precip),
      cloud: num(p["fraction-of-cloud-cover"]),
    };
  });
}

export async function getSea(lat: number, lon: number, models: SeaModel[]): Promise<{ model: SeaModel; hours: SeaHour[] } | null> {
  // Først punktet selv i hver model. Ligger det på land i modellen, prøves 4 punkter lidt længere ude (kun første model).
  const tries: [SeaModel, number, number][] = models.map((m) => [m, lat, lon]);
  for (const [dLat, dLon] of [[0, 0.08], [0, -0.08], [0.05, 0], [-0.05, 0]]) tries.push([models[0], lat + dLat, lon + dLon]);

  let fallback: { model: SeaModel; hours: SeaHour[] } | null = null;
  for (const [model, la, lo] of tries) {
    const features = await edr(model, lo, la, ["sea-mean-deviation", "water-temperature", "current-u", "current-v"]);
    if (!features?.length) continue;
    // Ligger punktet på land i modellen, er alle værdier tomme: prøv næste
    if (!features.some((f) => num(f.properties["water-temperature"]) !== null)) continue;
    // Et punkt helt uden strøm i alle timer er en død celle i modellen: prøv næste
    const dead = !features.some((f) => (num(f.properties["current-u"]) ?? 0) !== 0 || (num(f.properties["current-v"]) ?? 0) !== 0);

    const hours = features.map((f) => {
      const p = f.properties;
      const u = num(p["current-u"]);
      const v = num(p["current-v"]);
      const level = num(p["sea-mean-deviation"]);
      const speed = u !== null && v !== null ? Math.sqrt(u * u + v * v) * 100 : null;
      const dir = u !== null && v !== null ? ((Math.atan2(u, v) * 180) / Math.PI + 360) % 360 : null;
      return {
        time: String(p.step),
        waterLevel: round(level === null ? null : level * 100, 0),
        waterTemp: round(num(p["water-temperature"])),
        currentSpeed: round(speed, 0),
        currentDir: round(dir, 0),
      };
    });
    if (dead) {
      // Gem den som reserve, hvis ingen af de andre punkter er bedre
      fallback ??= { model, hours };
      continue;
    }
    return { model, hours };
  }
  return fallback;
}

const DIRS = ["N", "NNØ", "NØ", "ØNØ", "Ø", "ØSØ", "SØ", "SSØ", "S", "SSV", "SV", "VSV", "V", "VNV", "NV", "NNV"];
export function compass(deg: number | null) {
  if (deg === null) return "";
  return DIRS[Math.round((((deg % 360) + 360) % 360) / 22.5) % 16];
}
