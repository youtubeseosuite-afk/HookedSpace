// src/app/(app)/virksomheder/page.tsx
// NY FIL. Oversigt over godkendte virksomheder: put & take-søer, grejbutikker, foreninger og fiskeguider.
// Filtrér på type og landsdel, og søg på navn eller by. Offentlig og kan findes på Google.
// Nederst en opfordring til virksomheder om at oprette en side (/erhverv).

import type { Metadata } from "next";
import Link from "next/link";
import { Building2, MapPin, Search, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { BUSINESS_TYPES, businessImageUrl, businessTypeLabel } from "@/lib/business-options";
import { REGIONS } from "@/lib/regions";

type SP = { type?: string; landsdel?: string; q?: string };

export async function generateMetadata({ searchParams }: { searchParams: Promise<SP> }): Promise<Metadata> {
  const sp = await searchParams;
  const t = BUSINESS_TYPES.find((x) => x.key === sp.type);
  const r = REGIONS.find((x) => x.key === sp.landsdel);
  const what = t ? t.plural : "Put & Take, grejbutikker, foreninger og fiskeguider";
  const where = r ? ` i ${r.label}` : "";
  return {
    title: t || r ? `${what}${where}` : "Put & Take, fiskeguider, grejbutikker og foreninger",
    description: `Find ${what.toLowerCase()}${where} på FiskoMan – med adresse, åbningstider, kontakt og opslag.`,
    alternates: { canonical: "/virksomheder" },
    robots: { index: !sp.q, follow: true },
  };
}

type Row = {
  id: string;
  slug: string;
  name: string;
  type: string;
  city: string | null;
  region: string | null;
  logo_path: string | null;
  cover_path: string | null;
  followers_count: number;
  description: string | null;
};

export default async function BusinessesPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const type = BUSINESS_TYPES.find((t) => t.key === sp.type)?.key ?? null;
  const region = REGIONS.find((r) => r.key === sp.landsdel)?.key ?? null;
  const q = (sp.q ?? "").replace(/[%_,()*\\]/g, " ").trim().slice(0, 60);

  const supabase = await createClient();
  let query = supabase
    .from("businesses")
    .select("id, slug, name, type, city, region, logo_path, cover_path, followers_count, description")
    .eq("status", "approved")
    .order("followers_count", { ascending: false })
    .order("name")
    .limit(60);
  if (type) query = query.eq("type", type);
  if (region) query = query.eq("region", region);
  if (q) query = query.or(`name.ilike.%${q}%,city.ilike.%${q}%`);
  const { data } = await query;
  const rows = (data ?? []) as Row[];

  const href = (patch: Partial<Record<"type" | "landsdel" | "q", string | null>>) => {
    const p = new URLSearchParams();
    const t = patch.type !== undefined ? patch.type : type;
    const r = patch.landsdel !== undefined ? patch.landsdel : region;
    const qq = patch.q !== undefined ? patch.q : q;
    if (t) p.set("type", t);
    if (r) p.set("landsdel", r);
    if (qq) p.set("q", qq);
    const s = p.toString();
    return `/virksomheder${s ? `?${s}` : ""}`;
  };

  return (
    <main className="mx-auto max-w-3xl space-y-4 px-4 py-6 sm:py-8">
      <div>
        <h1 className="text-2xl font-bold text-deep-900">{BUSINESS_TYPES.find((t) => t.key === type)?.plural ?? "Put & Take, guider, butikker og foreninger"}</h1>
        <p className="text-sm text-deep-700">Find put & take-søer, fiskeguider, grejbutikker og fiskeriforeninger nær dig.</p>
      </div>

      {/* Filtre */}
      <div className="space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-mist-100">
        <div className="flex flex-wrap gap-2">
          <Link
            href={href({ type: null })}
            className={`rounded-full px-3 py-1.5 text-sm font-medium ${
              !type ? "bg-deep-900 text-white" : "bg-mist-50 text-deep-800 ring-1 ring-mist-100 hover:bg-mist-100"
            }`}
          >
            Alle
          </Link>
          {BUSINESS_TYPES.map((t) => (
            <Link
              key={t.key}
              href={href({ type: t.key })}
              className={`rounded-full px-3 py-1.5 text-sm font-medium ${
                type === t.key ? "bg-deep-900 text-white" : "bg-mist-50 text-deep-800 ring-1 ring-mist-100 hover:bg-mist-100"
              }`}
            >
              {t.plural}
            </Link>
          ))}
        </div>
        <form action="/virksomheder" className="flex flex-wrap gap-2">
          {type && <input type="hidden" name="type" value={type} />}
          <select
            name="landsdel"
            defaultValue={region ?? ""}
            className="rounded-lg border border-mist-100 bg-mist-50 px-3 py-2 text-sm text-deep-950 outline-none focus:border-deep-700"
          >
            <option value="">Hele landet</option>
            {REGIONS.map((r) => (
              <option key={r.key} value={r.key}>
                {r.label}
              </option>
            ))}
          </select>
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-deep-700" aria-hidden />
            <input
              name="q"
              defaultValue={q}
              placeholder="Søg på navn eller by"
              className="w-full rounded-lg border border-mist-100 bg-mist-50 py-2 pl-8 pr-3 text-sm outline-none focus:border-deep-700"
            />
          </div>
          <button className="rounded-lg bg-deep-900 px-4 py-2 text-sm font-semibold text-white hover:bg-deep-800">Søg</button>
        </form>
      </div>

      {/* Liste */}
      {rows.length === 0 ? (
        <div className="rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-mist-100">
          <Building2 className="mx-auto h-10 w-10 text-reed-500" aria-hidden />
          <p className="mt-3 font-semibold text-deep-900">Ingen her endnu</p>
          <p className="mt-1 text-sm text-deep-700">Kender du en sø eller butik, der burde være med? Send dem linket herunder.</p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {rows.map((b) => {
            const logo = businessImageUrl(b.logo_path);
            const cover = businessImageUrl(b.cover_path);
            const regionLabel = REGIONS.find((r) => r.key === b.region)?.label;
            return (
              <li key={b.id}>
                <Link
                  href={`/v/${b.slug}`}
                  className="block overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-mist-100 transition hover:ring-deep-700"
                >
                  <div className="h-20 bg-deep-900">
                    {cover && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={cover} alt="" className="h-full w-full object-cover" loading="lazy" />
                    )}
                  </div>
                  <div className="flex gap-3 p-3">
                    <span className="-mt-8 flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white text-lg font-bold text-deep-900 shadow ring-2 ring-white">
                      {logo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={logo} alt="" className="h-full w-full object-cover" loading="lazy" />
                      ) : (
                        b.name.charAt(0).toUpperCase()
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-deep-950">{b.name}</span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-deep-700">
                        <span>{businessTypeLabel(b.type)}</span>
                        {(b.city || regionLabel) && (
                          <span className="flex items-center gap-0.5">
                            <MapPin className="h-3 w-3" aria-hidden />
                            {b.city ?? regionLabel}
                          </span>
                        )}
                        <span className="flex items-center gap-0.5">
                          <Users className="h-3 w-3" aria-hidden />
                          {b.followers_count}
                        </span>
                      </span>
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {/* Til virksomheder */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-deep-900 p-5 text-mist-50">
        <div>
          <p className="font-semibold">Har du en sø, en butik eller en forening?</p>
          <p className="text-sm text-reed-300">Opret en gratis virksomhedsside og nå lystfiskerne i jeres område.</p>
        </div>
        <Link href="/erhverv" className="rounded-lg bg-lure-400 px-4 py-2.5 text-sm font-bold text-deep-950 hover:bg-lure-500">
          Læs mere
        </Link>
      </section>
    </main>
  );
}
