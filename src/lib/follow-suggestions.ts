// src/lib/follow-suggestions.ts
// NY FIL. Forslag til fiskere at følge. Bruges efter oprettelse (/velkommen/foelg) og i feedet, når man følger få.
// Point: opslag de seneste 60 dage (aktive fiskere først) + bonus for samme by og landsdel.
// Den, der inviterede dig, kommer altid øverst. Man får aldrig forslag om sig selv, folk man følger, eller supportkontoen.

import type { SupabaseClient } from "@supabase/supabase-js";
import { SUPPORT_USERNAME } from "@/lib/support";
import { regionLabel } from "@/lib/regions";

export type Suggestion = {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  city: string | null;
  reason: string;
};

type Prof = { id: string; username: string; display_name: string | null; avatar_url: string | null; city: string | null; region: string | null };

const norm = (s: string | null | undefined) => (s ?? "").trim().toLowerCase();

export async function getFollowSuggestions(
  supabase: SupabaseClient,
  meId: string,
  { limit = 10, invitedBy }: { limit?: number; invitedBy?: string | null } = {}
): Promise<Suggestion[]> {
  const since = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString();

  const [{ data: me }, { data: following }, { data: recent }] = await Promise.all([
    supabase.from("profiles").select("city, region").eq("id", meId).maybeSingle(),
    supabase.from("follows").select("following_id").eq("follower_id", meId),
    supabase.from("posts").select("user_id").eq("visibility", "public").gte("created_at", since).limit(2000),
  ]);

  const skip = new Set<string>([meId, ...((following ?? []).map((f) => f.following_id as string))]);

  // Antal opslag pr. person
  const activity = new Map<string, number>();
  for (const p of recent ?? []) {
    const uid = p.user_id as string;
    if (!skip.has(uid)) activity.set(uid, (activity.get(uid) ?? 0) + 1);
  }

  const cols = "id, username, display_name, avatar_url, city, region";
  const activeIds = [...activity.entries()].sort((a, b) => b[1] - a[1]).slice(0, 80).map(([id]) => id);
  const queries = [
    activeIds.length
      ? supabase.from("profiles").select(cols).in("id", activeIds).eq("onboarded", true)
      : Promise.resolve({ data: [] as Prof[] }),
    // Folk fra samme by, også uden nye opslag
    me?.city
      ? supabase.from("profiles").select(cols).eq("onboarded", true).ilike("city", me.city.replace(/[%_\\]/g, "")).limit(30)
      : Promise.resolve({ data: [] as Prof[] }),
    // Nyeste medlemmer som reserve
    supabase.from("profiles").select(cols).eq("onboarded", true).order("created_at", { ascending: false }).limit(30),
    invitedBy
      ? supabase.from("profiles").select(cols).eq("username", invitedBy).maybeSingle()
      : Promise.resolve({ data: null }),
  ] as const;
  const [a, b, c, inv] = await Promise.all(queries);

  const pool = new Map<string, Prof>();
  for (const p of [...((a.data ?? []) as Prof[]), ...((b.data ?? []) as Prof[]), ...((c.data ?? []) as Prof[])]) {
    if (!skip.has(p.id) && p.username && p.username !== SUPPORT_USERNAME) pool.set(p.id, p);
  }

  const myCity = norm(me?.city);
  const myRegion = me?.region ?? null;
  const scored = [...pool.values()].map((p) => {
    const posts = activity.get(p.id) ?? 0;
    const sameCity = !!myCity && norm(p.city) === myCity;
    const sameRegion = !!myRegion && p.region === myRegion;
    const score = Math.min(posts, 20) + (sameCity ? 8 : 0) + (sameRegion ? 5 : 0);
    const reason = sameCity
      ? `Fra ${p.city}`
      : sameRegion
        ? `Fra ${regionLabel(p.region)}`
        : posts >= 2
          ? `${posts} opslag den seneste tid`
          : "Ny på FiskoMan";
    return { p, score, reason };
  });
  scored.sort((x, y) => y.score - x.score);

  const out: Suggestion[] = [];
  const invited = inv.data as Prof | null;
  if (invited && !skip.has(invited.id)) {
    out.push({ ...pick(invited), reason: "Inviterede dig" });
    pool.delete(invited.id);
  }
  for (const s of scored) {
    if (out.length >= limit) break;
    if (invited && s.p.id === invited.id) continue;
    out.push({ ...pick(s.p), reason: s.reason });
  }
  return out;
}

function pick(p: Prof) {
  return { id: p.id, username: p.username, display_name: p.display_name, avatar_url: p.avatar_url, city: p.city };
}
