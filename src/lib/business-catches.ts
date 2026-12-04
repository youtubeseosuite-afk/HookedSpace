// src/lib/business-catches.ts
// NY FIL. Fangster "fanget hos" en virksomhed (posts.catch_business_id): de seneste med billede, månedens største
// (efter vægt) og antal i alt. Kun offentlige opslag uden for grupper. Bruges på virksomhedssiden (fangstvæg og topliste).

import { createClient } from "@/lib/supabase/server";
import { postImageUrl } from "@/lib/posts";

export type BusinessCatch = {
  id: string;
  created_at: string;
  weight_kg: number | null;
  length_cm: number | null;
  species: string | null;
  username: string | null;
  name: string | null;
  avatar_url: string | null;
  image: string | null;
};

type Raw = {
  id: string;
  created_at: string;
  weight_kg: number | null;
  length_cm: number | null;
  species: { name: string } | null;
  author: { username: string; display_name: string | null; avatar_url: string | null } | null;
  post_images: { storage_path: string; position: number }[] | null;
};

const SELECT =
  "id, created_at, weight_kg, length_cm, species:species!posts_species_id_fkey ( name ), author:profiles!posts_user_id_fkey ( username, display_name, avatar_url ), post_images ( storage_path, position )";

function toCatch(p: Raw): BusinessCatch {
  const first = [...(p.post_images ?? [])].sort((x, y) => x.position - y.position)[0];
  return {
    id: p.id,
    created_at: p.created_at,
    weight_kg: p.weight_kg,
    length_cm: p.length_cm,
    species: p.species?.name ?? null,
    username: p.author?.username ?? null,
    name: p.author?.display_name ?? p.author?.username ?? null,
    avatar_url: p.author?.avatar_url ?? null,
    image: first ? postImageUrl(first.storage_path) : null,
  };
}

// Første dag i denne måned kl. 00:00 dansk tid (som UTC-tidspunkt)
function monthStartIso() {
  const now = new Date();
  const dk = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Copenhagen", year: "numeric", month: "2-digit" }).format(now); // "2026-12"
  // Midnat dansk tid er 22 eller 23 UTC dagen før; 23:00 UTC giver en lille margen om vinteren og er tæt nok om sommeren
  const d = new Date(`${dk}-01T00:00:00+01:00`);
  return d.toISOString();
}

export async function businessCatches(businessId: string) {
  const supabase = await createClient();
  const base = () =>
    supabase
      .from("posts")
      .select(SELECT)
      .eq("catch_business_id", businessId)
      .eq("visibility", "public")
      .is("group_id", null)
      .not("species_id", "is", null);

  const [latest, top, count] = await Promise.all([
    base().order("created_at", { ascending: false }).limit(24),
    base().gte("created_at", monthStartIso()).not("weight_kg", "is", null).order("weight_kg", { ascending: false }).limit(5),
    supabase
      .from("posts")
      .select("id", { count: "exact", head: true })
      .eq("catch_business_id", businessId)
      .eq("visibility", "public")
      .is("group_id", null)
      .not("species_id", "is", null),
  ]);

  // Findes kolonnen ikke (SQL 037 ikke kørt), giver kaldene fejl: så vises ingen fangster
  const latestWithImage = ((latest.data ?? []) as unknown as Raw[])
    .map(toCatch)
    .filter((c) => c.image)
    .slice(0, 9);
  return {
    latest: latestWithImage,
    top: ((top.data ?? []) as unknown as Raw[]).map(toCatch),
    total: count.count ?? 0,
  };
}
