// src/components/follow-list.tsx
// NY FIL. Tællerne "følgere" og "følger" på profilsiden. Klik åbner en pop-up med listen over personer, med faner for begge.
// Listen hentes først, når pop-up'en åbnes.

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Tab = "followers" | "following";
type Person = { id: string; username: string; display_name: string | null; avatar_url: string | null; city: string | null };

const LIMIT = 300;

export default function FollowList({
  userId,
  followers,
  following,
}: {
  userId: string;
  followers: number;
  following: number;
}) {
  const [tab, setTab] = useState<Tab | null>(null);
  const [cache, setCache] = useState<Partial<Record<Tab, Person[]>>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!tab || cache[tab]) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      const supabase = createClient();
      const [mine, other] = tab === "followers" ? ["following_id", "follower_id"] : ["follower_id", "following_id"];
      const { data: rows } = await supabase.from("follows").select(other).eq(mine, userId).limit(LIMIT);
      const ids = ((rows ?? []) as unknown as Record<string, string>[]).map((r) => r[other]);
      let people: Person[] = [];
      if (ids.length) {
        const { data } = await supabase
          .from("profiles")
          .select("id, username, display_name, avatar_url, city")
          .in("id", ids)
          .not("username", "is", null);
        people = ((data ?? []) as Person[]).sort((a, b) =>
          (a.display_name ?? a.username).localeCompare(b.display_name ?? b.username, "da")
        );
      }
      if (!cancelled) {
        setCache((c) => ({ ...c, [tab]: people }));
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tab, cache, userId]);

  useEffect(() => {
    if (!tab) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setTab(null);
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [tab]);

  const list = tab ? cache[tab] : undefined;
  const tabClass = (t: Tab) =>
    `flex-1 border-b-2 py-3 text-sm font-semibold ${tab === t ? "border-deep-900 text-deep-950" : "border-transparent text-deep-700 hover:text-deep-900"}`;

  return (
    <>
      <div>
        <dt className="sr-only">Følgere</dt>
        <dd>
          <button type="button" onClick={() => setTab("followers")} className="hover:underline">
            <span className="font-bold text-deep-950">{followers}</span> <span className="text-deep-700">følgere</span>
          </button>
        </dd>
      </div>
      <div>
        <dt className="sr-only">Følger</dt>
        <dd>
          <button type="button" onClick={() => setTab("following")} className="hover:underline">
            <span className="font-bold text-deep-950">{following}</span> <span className="text-deep-700">følger</span>
          </button>
        </dd>
      </div>

      {tab && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-deep-950/60 sm:items-center sm:p-4"
          onMouseDown={(e) => e.target === e.currentTarget && setTab(null)}
          role="dialog"
          aria-modal="true"
          aria-label={tab === "followers" ? "Følgere" : "Følger"}
        >
          <div className="flex max-h-[80dvh] w-full max-w-md flex-col overflow-hidden rounded-t-2xl bg-white shadow-xl sm:rounded-2xl">
            <div className="flex items-center border-b border-mist-100 pl-2 pr-2">
              <button type="button" onClick={() => setTab("followers")} className={tabClass("followers")}>
                {followers} følgere
              </button>
              <button type="button" onClick={() => setTab("following")} className={tabClass("following")}>
                Følger {following}
              </button>
              <button
                type="button"
                onClick={() => setTab(null)}
                aria-label="Luk"
                className="ml-1 rounded-full p-1.5 text-deep-700 hover:bg-mist-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              {loading && !list ? (
                <div className="flex justify-center p-8">
                  <Loader2 className="h-6 w-6 animate-spin text-deep-700" aria-label="Henter" />
                </div>
              ) : !list || list.length === 0 ? (
                <p className="p-8 text-center text-sm text-deep-700">
                  {tab === "followers" ? "Ingen følger denne profil endnu." : "Følger ikke nogen endnu."}
                </p>
              ) : (
                <ul className="divide-y divide-mist-100">
                  {list.map((p) => {
                    const name = p.display_name ?? p.username;
                    return (
                      <li key={p.id}>
                        <Link href={`/u/${p.username}`} onClick={() => setTab(null)} className="flex items-center gap-3 px-4 py-3 hover:bg-mist-50">
                          {p.avatar_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={p.avatar_url} alt="" className="h-10 w-10 rounded-full object-cover" referrerPolicy="no-referrer" />
                          ) : (
                            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-reed-500 font-semibold text-white">
                              {name.charAt(0).toUpperCase()}
                            </span>
                          )}
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-semibold text-deep-950">{name}</span>
                            <span className="block truncate text-xs text-deep-700">
                              @{p.username}
                              {p.city ? ` · ${p.city}` : ""}
                            </span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
