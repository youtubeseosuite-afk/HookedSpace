// src/app/(app)/soeg/page.tsx
// NY FIL. Søgning fra topbjælken: finder fiskere (navn, brugernavn, by), virksomheder (navn, by) og grupper (navn, by).
// Uden søgeord vises de nyeste medlemmer. Erstatter den gamle "Find fiskere"-side (/opdag sender hertil).

import type { Metadata } from "next";
import Link from "next/link";
import { Building2, Globe, Lock, MapPin, Search, Users } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { businessImageUrl, businessTypeLabel } from "@/lib/business-options";
import FollowButton from "@/app/(app)/u/[username]/follow-button";

export const metadata: Metadata = {
  title: "Søg",
  robots: { index: false },
};

const LEVEL_LABEL: Record<string, string> = {
  begynder: "Begynder",
  oevet: "Øvet",
  erfaren: "Erfaren",
  ekspert: "Ekspert",
};

type Person = {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  city: string | null;
  experience_level: string | null;
};
type Biz = { id: string; slug: string; name: string; type: string; city: string | null; logo_path: string | null };
type Group = { id: string; slug: string; name: string; city: string | null; privacy: "public" | "private"; member_count: number };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const me = await requireProfile();
  const { q } = await searchParams;
  // Fjern tegn der har betydning i søgefilteret
  const term = (q ?? "").replace(/[,()*%_\\]/g, " ").trim().slice(0, 50);

  const supabase = await createClient();
  let peopleQ = supabase
    .from("profiles")
    .select("id, username, display_name, avatar_url, city, experience_level")
    .eq("onboarded", true)
    .neq("id", me.id)
    .limit(term ? 20 : 30);
  peopleQ = term
    ? peopleQ.or(`username.ilike.*${term}*,display_name.ilike.*${term}*,city.ilike.*${term}*`).order("display_name")
    : peopleQ.order("created_at", { ascending: false });

  const [pRes, bRes, gRes] = await Promise.all([
    peopleQ,
    term
      ? supabase
          .from("businesses")
          .select("id, slug, name, type, city, logo_path")
          .eq("status", "approved")
          .or(`name.ilike.*${term}*,city.ilike.*${term}*`)
          .order("followers_count", { ascending: false })
          .limit(8)
      : Promise.resolve({ data: [] }),
    term
      ? supabase
          .from("groups")
          .select("id, slug, name, city, privacy, member_count")
          .or(`name.ilike.*${term}*,city.ilike.*${term}*`)
          .order("member_count", { ascending: false })
          .limit(8)
      : Promise.resolve({ data: [] }),
  ]);
  const people = (pRes.data ?? []) as Person[];
  const businesses = (bRes.data ?? []) as Biz[];
  const groups = (gRes.data ?? []) as Group[];

  const ids = people.map((p) => p.id);
  let iFollow = new Set<string>();
  let followsMe = new Set<string>();
  if (ids.length > 0) {
    const [a, b] = await Promise.all([
      supabase.from("follows").select("following_id").eq("follower_id", me.id).in("following_id", ids),
      supabase.from("follows").select("follower_id").eq("following_id", me.id).in("follower_id", ids),
    ]);
    iFollow = new Set((a.data ?? []).map((r) => r.following_id));
    followsMe = new Set((b.data ?? []).map((r) => r.follower_id));
  }

  const nothing = term && people.length === 0 && businesses.length === 0 && groups.length === 0;

  return (
    <main className="mx-auto max-w-2xl space-y-6 px-4 py-6 sm:py-8">
      <form action="/soeg" method="get" className="flex gap-2">
        <div className="flex flex-1 items-center gap-2 rounded-lg border border-mist-100 bg-white px-3 focus-within:border-deep-700">
          <Search className="h-5 w-5 text-deep-700" aria-hidden />
          <input
            name="q"
            defaultValue={term}
            autoFocus={!term}
            placeholder="Søg efter fiskere, virksomheder og grupper"
            aria-label="Søg"
            className="w-full bg-transparent py-2.5 text-deep-950 outline-none"
          />
        </div>
        <button type="submit" className="rounded-lg bg-deep-900 px-4 text-sm font-semibold text-mist-50 hover:bg-deep-800">
          Søg
        </button>
      </form>

      {nothing && (
        <div className="rounded-2xl bg-white p-8 text-center text-sm text-deep-700 shadow-sm ring-1 ring-mist-100">
          Ingen resultater for &quot;{term}&quot;.
        </div>
      )}

      {businesses.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-deep-700">Virksomheder</h2>
          <ul className="divide-y divide-mist-100 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-mist-100">
            {businesses.map((b) => {
              const logo = businessImageUrl(b.logo_path);
              return (
                <li key={b.id}>
                  <Link href={`/v/${b.slug}`} className="flex items-center gap-3 p-4 hover:bg-mist-50">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-deep-900 text-lure-400">
                      {logo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={logo} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <Building2 className="h-5 w-5" aria-hidden />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-deep-950">{b.name}</span>
                      <span className="flex flex-wrap items-center gap-x-2 text-xs text-deep-700">
                        <span>{businessTypeLabel(b.type)}</span>
                        {b.city && (
                          <span className="flex items-center gap-0.5">
                            <MapPin className="h-3 w-3" aria-hidden />
                            {b.city}
                          </span>
                        )}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {groups.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-deep-700">Grupper</h2>
          <ul className="divide-y divide-mist-100 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-mist-100">
            {groups.map((g) => {
              const PrivacyIcon = g.privacy === "private" ? Lock : Globe;
              return (
                <li key={g.id}>
                  <Link href={`/g/${g.slug}`} className="flex items-center gap-3 p-4 hover:bg-mist-50">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-deep-900 text-lure-400">
                      <Users className="h-5 w-5" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-deep-950">{g.name}</span>
                      <span className="flex flex-wrap items-center gap-x-2 text-xs text-deep-700">
                        <span className="flex items-center gap-0.5">
                          <PrivacyIcon className="h-3 w-3" aria-hidden />
                          {g.privacy === "private" ? "Privat" : "Offentlig"}
                        </span>
                        <span>{g.member_count} medlemmer</span>
                        {g.city && <span>{g.city}</span>}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {people.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-deep-700">{term ? "Fiskere" : "Nyeste medlemmer"}</h2>
          <ul className="divide-y divide-mist-100 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-mist-100">
            {people.map((p) => {
              const name = p.display_name ?? p.username;
              return (
                <li key={p.id} className="flex items-center gap-3 p-4">
                  <Link href={`/u/${p.username}`} className="shrink-0">
                    {p.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.avatar_url} alt="" className="h-12 w-12 rounded-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-reed-500 text-lg font-semibold text-white">
                        {name.charAt(0).toUpperCase()}
                      </span>
                    )}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link href={`/u/${p.username}`} className="block truncate font-semibold text-deep-950 hover:underline">
                      {name}
                    </Link>
                    <p className="flex flex-wrap items-center gap-x-2 text-xs text-deep-700">
                      <span>@{p.username}</span>
                      {p.city && (
                        <span className="flex items-center gap-0.5">
                          <MapPin className="h-3 w-3" aria-hidden />
                          {p.city}
                        </span>
                      )}
                      {p.experience_level && <span>{LEVEL_LABEL[p.experience_level]}</span>}
                      {followsMe.has(p.id) && !iFollow.has(p.id) && <span className="font-medium text-deep-900">Følger dig</span>}
                    </p>
                  </div>
                  <FollowButton
                    myId={me.id}
                    targetId={p.id}
                    initiallyFollowing={iFollow.has(p.id)}
                    followsMe={followsMe.has(p.id)}
                  />
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </main>
  );
}
