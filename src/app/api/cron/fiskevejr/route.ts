// src/app/api/cron/fiskevejr/route.ts
// NY FIL. Fiskevejr-alarm: hver morgen tjekkes DMI for de pladser, brugerne har alarm på.
// Er fiskescoren for den valgte art mindst 70 i dagtimerne (kl. 6-22), får brugeren en push-besked.
// Kaldes af Vercel Cron (se vercel.json). Kræver CRON_SECRET som de andre cron-jobs.

import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { spotBySlug } from "@/lib/fishing-spots";
import { getSea, getWeather } from "@/lib/dmi";
import { SCORE_SPECIES, bestHour, scoreLabel, type ScoreSpecies } from "@/lib/fish-score";
import { sendPushToUser } from "@/lib/push";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const MIN_SCORE = 70;
const fmtHour = new Intl.DateTimeFormat("da-DK", { timeZone: "Europe/Copenhagen", hour: "2-digit", minute: "2-digit" });

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Ikke tilladt" }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data: alerts, error } = await admin.from("weather_alerts").select("user_id, spot, species");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!alerts?.length) return NextResponse.json({ sent: 0 });

  // Dagtimer i dag (dansk tid): fra nu til 16 timer frem
  const from = Date.now();
  const to = from + 16 * 3600_000;

  let sent = 0;
  const spots = [...new Set(alerts.map((a) => a.spot))];
  // Én plads ad gangen, så DMI ikke får mange kald på én gang
  for (const slug of spots) {
    const spot = spotBySlug(slug);
    if (!spot) continue;
    const wx = await getWeather(spot.lat, spot.lon);
    if (!wx) continue;
    const sea = (await getSea(spot.seaLat ?? spot.lat, spot.seaLon ?? spot.lon, spot.sea))?.hours ?? [];

    for (const a of alerts.filter((x) => x.spot === slug)) {
      const sp = a.species as ScoreSpecies;
      const best = bestHour(sp, wx, sea, spot.lat, spot.lon, from, to);
      if (!best || best.score < MIN_SCORE) continue;
      const name = SCORE_SPECIES.find((s) => s.key === sp)?.name ?? "Fisk";
      const res = await sendPushToUser(a.user_id, {
        title: `${scoreLabel(best.score)} ${name.toLowerCase()}vejr i dag`,
        body: `${spot.name}: bedst omkring kl. ${fmtHour.format(new Date(best.time))} (${best.score} af 100).`,
        url: `/vejr/${spot.slug}`,
        tag: `vejr-${spot.slug}-${sp}`,
      });
      sent += res.sent;
    }
  }
  return NextResponse.json({ spots: spots.length, sent });
}
