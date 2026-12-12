// src/app/api/vejr/[spot]/route.ts
// NY FIL. Kort vejr-opsummering for én plads til popup'en på kortet (/vejr). Data fra DMI, gemt en time.

import { NextResponse } from "next/server";
import { spotBySlug } from "@/lib/fishing-spots";
import { compass, getSea, getWeather } from "@/lib/dmi";
import { SCORE_SPECIES, fishScore } from "@/lib/fish-score";

export const maxDuration = 60;

function nearest<T extends { time: string }>(rows: T[], at: number) {
  let best = -1;
  let diff = Infinity;
  rows.forEach((r, i) => {
    const d = Math.abs(Date.parse(r.time) - at);
    if (d < diff) {
      diff = d;
      best = i;
    }
  });
  return diff <= 90 * 60_000 ? best : -1;
}

export async function GET(_req: Request, { params }: { params: Promise<{ spot: string }> }) {
  const spot = spotBySlug((await params).spot);
  if (!spot) return NextResponse.json({ error: "Ukendt plads" }, { status: 404 });

  const [wx, sea] = await Promise.all([getWeather(spot.lat, spot.lon), getSea(spot.seaLat ?? spot.lat, spot.seaLon ?? spot.lon, spot.sea)]);
  const now = Date.now();
  const wi = wx ? nearest(wx, now) : -1;
  const hours = sea?.hours ?? [];
  const si = nearest(hours, now);
  const w = wi >= 0 && wx ? wx[wi] : null;
  const s = si >= 0 ? hours[si] : null;
  const before = wi >= 3 && wx ? wx[wi - 3].pressure : null;
  const trend = w?.pressure != null && before != null ? w.pressure - before : null;

  return NextResponse.json(
    {
      airTemp: w?.airTemp ?? null,
      windSpeed: w?.windSpeed ?? null,
      windGust: w?.windGust ?? null,
      windFrom: w ? compass(w.windDir) : null,
      waterLevel: s?.waterLevel ?? null,
      currentSpeed: s?.currentSpeed ?? null,
      waterTemp: s?.waterTemp ?? null,
      scores: SCORE_SPECIES.map((sp) => ({
        name: sp.name,
        score: w || s ? fishScore(sp.key, { time: new Date(now).toISOString(), w, s, pressureTrend: trend, lat: spot.lat, lon: spot.lon }) : null,
      })),
    },
    { headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600" } },
  );
}
