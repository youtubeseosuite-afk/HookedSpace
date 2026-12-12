// src/app/(app)/vejr/[spot]/page.tsx
// NY FIL. Fiskevejr for én plads: "lige nu", sol og måne, time for time de næste 48 timer og 5 dagskort.
// Vejret kommer fra DMI HARMONIE (ca. 2,5 døgn), havet fra DMI DKSS (5 døgn). Svar fra DMI gemmes en time.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUp, ChevronLeft, Droplets, Gauge, Moon, Sunrise, Sunset, Thermometer, Waves, Wind } from "lucide-react";
import SunCalc from "suncalc";
import { FISHING_SPOTS, spotBySlug } from "@/lib/fishing-spots";
import { compass, getSea, getWeather, type SeaHour, type WeatherHour } from "@/lib/dmi";
import { SCORE_SPECIES, fishScore, scoreLabel, type ScoreSpecies } from "@/lib/fish-score";
import { createClient } from "@/lib/supabase/server";
import { articlesBySlugs } from "@/lib/articles";
import { articlePath } from "@/lib/article-options";
import { spotArticleSlugs } from "@/lib/spot-articles";
import AlertBox from "./alert-box";

export const maxDuration = 60;

const TZ = "Europe/Copenhagen";
type Params = { spot: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const spot = spotBySlug((await params).spot);
  if (!spot) return {};
  const title = `Vandstand ${spot.town} i dag: strøm, vind og fiskevejr`;
  const description = `Vandstand ${spot.town} time for time, plus strøm, vandtemperatur, vind, lufttryk og fiskescore for ${spot.name} de næste 5 døgn. Fra DMI.`;
  return {
    title,
    description,
    alternates: { canonical: `/vejr/${spot.slug}` },
    openGraph: { title: `${title} – FiskoMan`, description, url: `/vejr/${spot.slug}`, siteName: "FiskoMan", type: "website" },
  };
}

// ---------- hjælpere ----------

const fmtHour = new Intl.DateTimeFormat("da-DK", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });
const fmtDay = new Intl.DateTimeFormat("da-DK", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" });
const fmtWeekdayShort = new Intl.DateTimeFormat("da-DK", { timeZone: TZ, weekday: "short", day: "numeric", month: "short" });
const dayKeyFmt = new Intl.DateTimeFormat("sv-SE", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
const dayKey = (d: Date) => dayKeyFmt.format(d); // YYYY-MM-DD i dansk tid

const v = (n: number | null | undefined, unit = "", d = 0) =>
  n === null || n === undefined ? "–" : `${n.toFixed(d).replace(".", ",").replace(/^-(0(,0+)?)$/, "$1")}${unit}`;
const signed = (n: number | null | undefined, unit = "") => (n === null || n === undefined ? "–" : `${n > 0 ? "+" : ""}${n}${unit}`);

function moonName(phase: number) {
  if (phase < 0.03 || phase > 0.97) return "Nymåne";
  if (phase < 0.22) return "Tiltagende måne";
  if (phase < 0.28) return "Første kvarter";
  if (phase < 0.47) return "Tiltagende måne";
  if (phase < 0.53) return "Fuldmåne";
  if (phase < 0.72) return "Aftagende måne";
  if (phase < 0.78) return "Sidste kvarter";
  return "Aftagende måne";
}

function sunMoon(date: Date, lat: number, lon: number) {
  // Middag dansk tid giver den rigtige dag for sol og måne
  const noon = new Date(`${dayKey(date)}T12:00:00Z`);
  const sun = SunCalc.getTimes(noon, lat, lon);
  const moon = SunCalc.getMoonIllumination(noon);
  return { sunrise: sun.sunrise, sunset: sun.sunset, moonPhase: moon.phase, moonLight: Math.round(moon.fraction * 100) };
}

function Arrow({ deg, label }: { deg: number | null; label: string }) {
  if (deg === null) return null;
  return <ArrowUp className="inline h-4 w-4 shrink-0" style={{ transform: `rotate(${deg}deg)` }} aria-label={label} />;
}

// Vindpil peger dertil, hvor vinden blæser hen (vindretning + 180)
const WindArrow = ({ dir }: { dir: number | null }) => <Arrow deg={dir === null ? null : (dir + 180) % 360} label={`Vind fra ${compass(dir)}`} />;
const CurrentArrow = ({ dir }: { dir: number | null }) => <Arrow deg={dir} label={`Strøm mod ${compass(dir)}`} />;

function nearestIndex<T extends { time: string }>(rows: T[], at: number) {
  let best = -1;
  let bestDiff = Infinity;
  rows.forEach((r, i) => {
    const diff = Math.abs(Date.parse(r.time) - at);
    if (diff < bestDiff) {
      best = i;
      bestDiff = diff;
    }
  });
  return bestDiff <= 90 * 60_000 ? best : -1;
}

// ---------- siden ----------

export default async function SpotWeatherPage({ params }: { params: Promise<Params> }) {
  const spot = spotBySlug((await params).spot);
  if (!spot) notFound();

  const supabase = await createClient();
  const [weather, sea, auth, reads] = await Promise.all([
    getWeather(spot.lat, spot.lon),
    getSea(spot.seaLat ?? spot.lat, spot.seaLon ?? spot.lon, spot.sea),
    supabase.auth.getUser(),
    articlesBySlugs(spotArticleSlugs(spot)).then((xs) => xs.slice(0, 4)),
  ]);
  const userId = auth.data.user?.id ?? null;
  let myAlerts: ScoreSpecies[] = [];
  if (userId) {
    const { data } = await supabase.from("weather_alerts").select("species").eq("user_id", userId).eq("spot", spot.slug);
    myAlerts = (data ?? []).map((r) => r.species as ScoreSpecies);
  }
  const seaHours: SeaHour[] = sea?.hours ?? [];
  const wxHours: WeatherHour[] = weather ?? [];

  const now = Date.now();
  const wi = nearestIndex(wxHours, now);
  const si = nearestIndex(seaHours, now);
  const wNow = wi >= 0 ? wxHours[wi] : null;
  const sNow = si >= 0 ? seaHours[si] : null;
  const p3 = wi >= 0 ? wxHours[wi + 3]?.pressure ?? null : null;
  const pressureTrend = wNow?.pressure != null && p3 != null ? p3 - wNow.pressure : null;

  // Time for time: de næste 48 timer, med havdata og vejrdata slået sammen på tidspunkt
  const start = now - 30 * 60_000;
  const end = now + 48 * 3600_000;
  const times = new Set<string>();
  for (const r of [...wxHours, ...seaHours]) {
    const t = Date.parse(r.time);
    if (t >= start && t <= end) times.add(new Date(t).toISOString());
  }
  const wxBy = new Map(wxHours.map((r) => [new Date(r.time).toISOString(), r]));
  const seaBy = new Map(seaHours.map((r) => [new Date(r.time).toISOString(), r]));
  const rows = [...times].sort().map((t) => ({ t, w: wxBy.get(t), s: seaBy.get(t) }));

  // Fiskescore: lige nu og bedste time de næste 48 timer
  const wxIdx = new Map(wxHours.map((r, i) => [new Date(r.time).toISOString(), i]));
  const trendAt = (t: string) => {
    const i = wxIdx.get(t);
    if (i === undefined) return null;
    const p = wxHours[i].pressure;
    const before = wxHours[i - 3]?.pressure;
    return p != null && before != null ? p - before : null;
  };
  const scores = SCORE_SPECIES.map((sp) => {
    const list = rows.map((r) => ({
      t: r.t,
      score: fishScore(sp.key, { time: r.t, w: r.w ?? null, s: r.s ?? null, pressureTrend: trendAt(r.t), lat: spot.lat, lon: spot.lon }),
    }));
    const best = list.reduce((a, b) => (b.score > a.score ? b : a), list[0] ?? { t: "", score: 0 });
    return { ...sp, now: list[0]?.score ?? null, best };
  });

  // 5 dagskort
  const days: string[] = [];
  for (let i = 0; i < 5; i++) days.push(dayKey(new Date(now + i * 86_400_000)));
  const dayCards = days.map((key) => {
    const w = wxHours.filter((r) => dayKey(new Date(r.time)) === key);
    const s = seaHours.filter((r) => dayKey(new Date(r.time)) === key);
    const nums = (xs: (number | null)[]) => xs.filter((x): x is number => x !== null);
    const temps = nums(w.map((r) => r.airTemp));
    const winds = nums(w.map((r) => r.windSpeed));
    const gusts = nums(w.map((r) => r.windGust));
    const rain = nums(w.map((r) => r.precip));
    const levels = nums(s.map((r) => r.waterLevel));
    const water = nums(s.map((r) => r.waterTemp));
    const currents = nums(s.map((r) => r.currentSpeed));
    // Mest almindelige vindretning midt på dagen
    const midday = w.find((r) => fmtHour.format(new Date(r.time)).startsWith("12")) ?? w[Math.floor(w.length / 2)];
    return {
      key,
      date: new Date(`${key}T12:00:00Z`),
      hasWx: w.length > 0,
      hasSea: s.length > 0,
      tMin: temps.length ? Math.min(...temps) : null,
      tMax: temps.length ? Math.max(...temps) : null,
      windMax: winds.length ? Math.max(...winds) : null,
      gustMax: gusts.length ? Math.max(...gusts) : null,
      windDir: midday?.windDir ?? null,
      rain: rain.length ? Math.round(rain.reduce((a, b) => a + b, 0) * 10) / 10 : null,
      lvMin: levels.length ? Math.min(...levels) : null,
      lvMax: levels.length ? Math.max(...levels) : null,
      water: water.length ? Math.round((water.reduce((a, b) => a + b, 0) / water.length) * 10) / 10 : null,
      currentMax: currents.length ? Math.max(...currents) : null,
      ...sunMoon(new Date(`${key}T12:00:00Z`), spot.lat, spot.lon),
    };
  });
  const today = dayCards[0];
  const others = FISHING_SPOTS.filter((s) => s.region === spot.region && s.slug !== spot.slug);

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:py-8">
      <Link href="/vejr" className="inline-flex items-center gap-1 text-sm font-medium text-deep-800 hover:underline">
        <ChevronLeft className="h-4 w-4" aria-hidden /> Alle pladser
      </Link>

      {/* Lige nu */}
      <header className="rounded-3xl bg-deep-900 p-6 text-mist-50 sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-lure-400">Fiskevejr · {spot.region}</p>
        <h1 className="mt-1 text-3xl font-bold sm:text-4xl">Vandstand {spot.town} i dag</h1>
        <p className="mt-1 text-sm text-reed-300">{spot.name}: vandstand, strøm, vind og fiskevejr time for time. Data fra DMI.</p>
        <p className="mt-1 text-sm text-reed-300">Lige nu · {fmtHour.format(new Date(now))}</p>

        <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <NowItem icon={<Thermometer className="h-4 w-4" aria-hidden />} label="Luft" value={v(wNow?.airTemp, " °C", 1)} />
          <NowItem
            icon={<Wind className="h-4 w-4" aria-hidden />}
            label="Vind"
            value={
              wNow ? (
                <span className="inline-flex items-center gap-1">
                  {v(wNow.windSpeed, "", 0)} ({v(wNow.windGust, "", 0)}) m/s <WindArrow dir={wNow.windDir} /> {compass(wNow.windDir)}
                </span>
              ) : (
                "–"
              )
            }
          />
          <NowItem
            icon={<Gauge className="h-4 w-4" aria-hidden />}
            label="Lufttryk"
            value={
              wNow?.pressure != null
                ? `${wNow.pressure} hPa ${pressureTrend === null ? "" : pressureTrend >= 1 ? "↑ stiger" : pressureTrend <= -1 ? "↓ falder" : "→ stabilt"}`
                : "–"
            }
          />
          <NowItem icon={<Waves className="h-4 w-4" aria-hidden />} label="Vandstand" value={signed(sNow?.waterLevel, " cm")} />
          <NowItem
            icon={<Waves className="h-4 w-4" aria-hidden />}
            label="Strøm"
            value={
              sNow ? (
                <span className="inline-flex items-center gap-1">
                  {v(sNow.currentSpeed, " cm/s")} <CurrentArrow dir={sNow.currentDir} /> mod {compass(sNow.currentDir)}
                </span>
              ) : (
                "–"
              )
            }
          />
          <NowItem icon={<Droplets className="h-4 w-4" aria-hidden />} label="Vandtemperatur" value={v(sNow?.waterTemp, " °C", 1)} />
        </dl>

        <div className="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-sm text-reed-300">
          <span className="inline-flex items-center gap-1.5">
            <Sunrise className="h-4 w-4" aria-hidden /> Solopgang {fmtHour.format(today.sunrise)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Sunset className="h-4 w-4" aria-hidden /> Solnedgang {fmtHour.format(today.sunset)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Moon className="h-4 w-4" aria-hidden /> {moonName(today.moonPhase)} ({today.moonLight} % lys)
          </span>
        </div>

        {(!weather || !sea) && (
          <p className="mt-4 rounded-xl bg-deep-800 px-3 py-2 text-sm text-reed-300">
            DMI svarer ikke lige nu{!weather && !sea ? "" : !weather ? " på vejret" : " på havdata"}. Prøv igen om lidt.
          </p>
        )}
      </header>

      {/* Fiskeudsigt */}
      {rows.length > 0 && (
        <section aria-labelledby="udsigt">
          <h2 id="udsigt" className="mb-3 text-xl font-bold text-deep-950">
            Fiskeudsigt
          </h2>
          <ul className="grid gap-3 sm:grid-cols-3">
            {scores.map((sc) => (
              <li key={sc.key} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-mist-100">
                <p className="font-bold text-deep-950">{sc.name}</p>
                {sc.now !== null && (
                  <p className="mt-1 text-sm text-deep-800">
                    Lige nu: <span className="font-semibold">{scoreLabel(sc.now)}</span> ({sc.now} af 100)
                  </p>
                )}
                {sc.best.t && (
                  <p className="mt-0.5 text-sm text-deep-800">
                    Bedst: <span className="capitalize">{fmtWeekdayShort.format(new Date(sc.best.t))}</span> kl. {fmtHour.format(new Date(sc.best.t))} ({sc.best.score} af 100)
                  </p>
                )}
                <div className="mt-2 h-2 rounded-full bg-mist-100">
                  <div className="h-2 rounded-full bg-lure-400" style={{ width: `${sc.now ?? 0}%` }} />
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-reed-500">
            Scoren er en tommelfingerregel ud fra vandtemperatur, vind, strøm, lufttryk, skydække og lys. Den kender ikke kysten, så tjek selv om vinden er på eller fra land.
          </p>
        </section>
      )}

      <AlertBox spot={spot.slug} userId={userId} initial={myAlerts} />

      {/* 5 døgn */}
      <section aria-labelledby="dage">
        <h2 id="dage" className="mb-3 text-xl font-bold text-deep-950">
          De næste 5 dage
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {dayCards.map((d) => (
            <li key={d.key} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-mist-100">
              <p className="font-bold capitalize text-deep-950">{fmtDay.format(d.date)}</p>
              <dl className="mt-2 space-y-1 text-sm text-deep-800">
                {d.hasWx ? (
                  <>
                    <Row label="Luft" value={`${v(d.tMin, "", 0)} til ${v(d.tMax, " °C", 0)}`} />
                    <Row
                      label="Vind"
                      value={
                        <span className="inline-flex items-center gap-1">
                          op til {v(d.windMax)} ({v(d.gustMax)}) m/s <WindArrow dir={d.windDir} /> {compass(d.windDir)}
                        </span>
                      }
                    />
                    <Row label="Nedbør" value={v(d.rain, " mm", 1)} />
                  </>
                ) : (
                  <Row label="Vejr" value="Ingen prognose endnu" />
                )}
                {d.hasSea && (
                  <>
                    <Row label="Vandstand" value={`${signed(d.lvMin)} til ${signed(d.lvMax, " cm")}`} />
                    <Row label="Strøm" value={`op til ${v(d.currentMax, " cm/s")}`} />
                    <Row label="Vand" value={v(d.water, " °C", 1)} />
                  </>
                )}
                <Row label="Sol" value={`${fmtHour.format(d.sunrise)}–${fmtHour.format(d.sunset)}`} />
                <Row label="Måne" value={`${moonName(d.moonPhase)}, ${d.moonLight} %`} />
              </dl>
            </li>
          ))}
        </ul>
      </section>

      {/* Time for time */}
      {rows.length > 0 && (
        <section aria-labelledby="timer">
          <h2 id="timer" className="mb-3 text-xl font-bold text-deep-950">
            Time for time, 48 timer
          </h2>
          <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-mist-100">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-mist-50 text-left text-xs uppercase tracking-wide text-deep-800">
                <tr>
                  <th className="px-3 py-2">Tid</th>
                  <th className="px-3 py-2">Luft</th>
                  <th className="px-3 py-2">Vind (stød) m/s</th>
                  <th className="px-3 py-2">Regn</th>
                  <th className="px-3 py-2">Tryk</th>
                  <th className="px-3 py-2">Vandstand</th>
                  <th className="px-3 py-2">Strøm</th>
                  <th className="px-3 py-2">Vand</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ t, w, s }, i) => {
                  const d = new Date(t);
                  const newDay = i === 0 || dayKey(d) !== dayKey(new Date(rows[i - 1].t));
                  return (
                    <tr key={t} className={newDay ? "border-t-2 border-mist-100" : "border-t border-mist-50"}>
                      <td className="whitespace-nowrap px-3 py-1.5 font-medium text-deep-950">
                        {newDay && <span className="mr-1 capitalize text-reed-500">{fmtWeekdayShort.format(d)}</span>}
                        {fmtHour.format(d)}
                      </td>
                      <td className="px-3 py-1.5">{v(w?.airTemp, "°", 0)}</td>
                      <td className="whitespace-nowrap px-3 py-1.5">
                        {w ? (
                          <span className="inline-flex items-center gap-1">
                            {v(w.windSpeed)} ({v(w.windGust)}) <WindArrow dir={w.windDir} /> {compass(w.windDir)}
                          </span>
                        ) : (
                          "–"
                        )}
                      </td>
                      <td className="px-3 py-1.5">{w?.precip ? v(w.precip, "", 1) : w ? "0" : "–"}</td>
                      <td className="px-3 py-1.5">{v(w?.pressure)}</td>
                      <td className="px-3 py-1.5">{signed(s?.waterLevel, " cm")}</td>
                      <td className="whitespace-nowrap px-3 py-1.5">
                        {s ? (
                          <span className="inline-flex items-center gap-1">
                            {v(s.currentSpeed)} <CurrentArrow dir={s.currentDir} />
                          </span>
                        ) : (
                          "–"
                        )}
                      </td>
                      <td className="px-3 py-1.5">{v(s?.waterTemp, "°", 1)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-reed-500">
            Vandstand er i forhold til normal middelvandstand. Strøm i cm/s, pilen viser hvor strømmen løber hen. Vindpilen viser hvor vinden blæser hen.
          </p>
        </section>
      )}

      {reads.length > 0 && (
        <section aria-labelledby="fiskeskole">
          <h2 id="fiskeskole" className="mb-2 text-lg font-bold text-deep-950">
            Læs i Fiskeskolen
          </h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {reads.map((r) => (
              <li key={r.id}>
                <Link href={articlePath(r)} className="block rounded-xl bg-white px-3 py-2.5 ring-1 ring-mist-100 hover:ring-deep-700">
                  <span className="block font-medium text-deep-800">{r.title}</span>
                  {r.teaser && <span className="mt-0.5 line-clamp-2 block text-sm text-reed-600">{r.teaser}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {others.length > 0 && (
        <section aria-labelledby="flere">
          <h2 id="flere" className="mb-2 text-lg font-bold text-deep-950">
            Flere pladser i {spot.region}
          </h2>
          <ul className="flex flex-wrap gap-2">
            {others.map((o) => (
              <li key={o.slug}>
                <Link href={`/vejr/${o.slug}`} className="inline-block rounded-full bg-white px-3 py-1.5 text-sm font-medium text-deep-800 ring-1 ring-mist-100 hover:ring-deep-700">
                  {o.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-xs text-reed-500">
        Data: DMI (Danmarks Meteorologiske Institut), licens CC BY 4.0. Vejr fra HARMONIE, hav fra DKSS. Opdateres hver time. Prognoser kan tage fejl, så tjek altid forholdene på stedet.
      </p>
    </main>
  );
}

function NowItem({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-deep-800 px-3 py-2.5">
      <dt className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-reed-300">
        {icon} {label}
      </dt>
      <dd className="mt-0.5 font-semibold">{value}</dd>
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-reed-500">{label}</dt>
      <dd className="text-right">{value}</dd>
    </div>
  );
}
