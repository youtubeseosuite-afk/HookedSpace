// src/app/(app)/virksomhed/[id]/stats.tsx
// NY FIL. Statistik i kontrolpanelet: sidevisninger, klik (hjemmeside, telefon, mail, kort) og nye følgere
// de sidste 30 dage, sammenlignet med de 30 dage før. Søjlediagram med visninger pr. dag.
// Tallene kommer fra business_stats_daily (kun synlig for virksomhedens administratorer).

import { Eye, Globe, MapPin, MousePointerClick, Phone, TrendingDown, TrendingUp, UserPlus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

type Day = {
  day: string;
  page_views: number;
  website_clicks: number;
  phone_clicks: number;
  email_clicks: number;
  map_clicks: number;
};

const TZ = "Europe/Copenhagen";
const isoDay = (d: Date) => d.toLocaleDateString("sv-SE", { timeZone: TZ });

function Change({ now, before }: { now: number; before: number }) {
  if (before === 0) return now > 0 ? <span className="text-xs text-reed-500">Ny</span> : null;
  const pct = Math.round(((now - before) / before) * 100);
  if (pct === 0) return <span className="text-xs text-deep-700">±0 %</span>;
  const up = pct > 0;
  return (
    <span className={`flex items-center gap-0.5 text-xs font-medium ${up ? "text-reed-500" : "text-red-700"}`}>
      {up ? <TrendingUp className="h-3 w-3" aria-hidden /> : <TrendingDown className="h-3 w-3" aria-hidden />}
      {up ? "+" : ""}
      {pct} %
    </span>
  );
}

function Tile({
  icon: Icon,
  label,
  value,
  before,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number;
  before: number;
}) {
  return (
    <div className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-mist-100">
      <p className="flex items-center gap-1.5 text-xs text-deep-700">
        <Icon className="h-3.5 w-3.5" aria-hidden />
        {label}
      </p>
      <div className="mt-1 flex items-baseline justify-between gap-2">
        <span className="text-2xl font-bold tabular-nums text-deep-950">{value.toLocaleString("da-DK")}</span>
        <Change now={value} before={before} />
      </div>
    </div>
  );
}

export default async function BusinessStats({ businessId }: { businessId: string }) {
  const supabase = await createClient();
  const today = new Date();
  const from60 = isoDay(new Date(today.getTime() - 59 * 86_400_000));
  const from30 = isoDay(new Date(today.getTime() - 29 * 86_400_000));

  const [{ data: statRows }, { data: followRows }] = await Promise.all([
    supabase
      .from("business_stats_daily")
      .select("day, page_views, website_clicks, phone_clicks, email_clicks, map_clicks")
      .eq("business_id", businessId)
      .gte("day", from60),
    supabase
      .from("business_follows")
      .select("created_at")
      .eq("business_id", businessId)
      .gte("created_at", new Date(today.getTime() - 60 * 86_400_000).toISOString()),
  ]);

  const rows = (statRows ?? []) as Day[];
  const sum = (list: Day[], f: (d: Day) => number) => list.reduce((a, d) => a + f(d), 0);
  const recent = rows.filter((d) => d.day >= from30);
  const prev = rows.filter((d) => d.day < from30);
  const clicks = (d: Day) => d.website_clicks + d.phone_clicks + d.email_clicks + d.map_clicks;

  const follows = (followRows ?? []).map((f) => isoDay(new Date(f.created_at as string)));
  const followsRecent = follows.filter((d) => d >= from30).length;
  const followsPrev = follows.length - followsRecent;

  // 30 dage til søjlediagrammet
  const byDay = new Map(rows.map((d) => [d.day, d]));
  const days = Array.from({ length: 30 }, (_, i) => {
    const key = isoDay(new Date(today.getTime() - (29 - i) * 86_400_000));
    return { key, views: byDay.get(key)?.page_views ?? 0, clicks: byDay.get(key) ? clicks(byDay.get(key)!) : 0 };
  });
  const max = Math.max(1, ...days.map((d) => d.views));
  const views30 = sum(recent, (d) => d.page_views);

  return (
    <section className="space-y-3">
      <h2 className="font-semibold text-deep-900">Statistik – sidste 30 dage</h2>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Tile icon={Eye} label="Sidevisninger" value={views30} before={sum(prev, (d) => d.page_views)} />
        <Tile icon={MousePointerClick} label="Klik i alt" value={sum(recent, clicks)} before={sum(prev, clicks)} />
        <Tile icon={UserPlus} label="Nye følgere" value={followsRecent} before={followsPrev} />
        <Tile icon={Globe} label="Klik på hjemmeside" value={sum(recent, (d) => d.website_clicks)} before={sum(prev, (d) => d.website_clicks)} />
        <Tile icon={Phone} label="Klik på telefon" value={sum(recent, (d) => d.phone_clicks)} before={sum(prev, (d) => d.phone_clicks)} />
        <Tile
          icon={MapPin}
          label="Mail og kort"
          value={sum(recent, (d) => d.email_clicks + d.map_clicks)}
          before={sum(prev, (d) => d.email_clicks + d.map_clicks)}
        />
      </div>

      <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-mist-100">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-sm font-medium text-deep-900">Sidevisninger pr. dag</p>
          <span className="flex items-center gap-1 text-xs text-deep-700">
            Hold musen over en søjle for detaljer
          </span>
        </div>
        {views30 === 0 ? (
          <p className="py-6 text-center text-sm text-deep-700">
            Ingen visninger endnu. Del linket til jeres side, så kommer tallene.
          </p>
        ) : (
          <>
            <div className="flex h-28 items-end gap-[3px]" role="img" aria-label="Sidevisninger pr. dag de sidste 30 dage">
              {days.map((d) => (
                <div
                  key={d.key}
                  title={`${d.key}: ${d.views} visninger, ${d.clicks} klik`}
                  className="flex-1 rounded-t bg-deep-700"
                  style={{ height: `${Math.max(d.views > 0 ? 4 : 2, (d.views / max) * 112)}px`, opacity: d.views > 0 ? 1 : 0.2 }}
                />
              ))}
            </div>
            <div className="mt-1 flex justify-between text-[10px] text-deep-700">
              <span>For 30 dage siden</span>
              <span>I dag</span>
            </div>
          </>
        )}
      </div>
      <p className="text-xs text-deep-700">Jeres egne besøg tælles ikke med. Samme person tælles én gang pr. dag.</p>
    </section>
  );
}
