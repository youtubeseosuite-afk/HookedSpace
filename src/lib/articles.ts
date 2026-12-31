// src/lib/articles.ts
// NY FIL. Fiskeskolen på serveren: henter udgivne artikler, én artikel, relaterede artikler og seneste fangster af artiklens arter.
// Row Level Security viser kun udgivne artikler til almindelige brugere. Admins kan også se kladder (til forhåndsvisning).

import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { postImageUrl } from "@/lib/posts";

export type ArticleCard = {
  id: string;
  slug: string;
  category: string;
  title: string;
  teaser: string | null;
  cover_path: string | null;
  cover_alt: string | null;
  level: string | null;
  is_pillar: boolean;
  reading_minutes: number;
  published_at: string | null;
  updated_at: string;
};

export type Article = ArticleCard & {
  body: string;
  tags: string[];
  species_ids: number[];
  status: "draft" | "published";
  seo_title: string | null;
  seo_description: string | null;
  views: number;
  useful_count: number;
  comment_count: number;
  author: { username: string; display_name: string | null; avatar_url: string | null } | null;
};

const CARD = "id, slug, category, title, teaser, cover_path, cover_alt, level, is_pillar, reading_minutes, published_at, updated_at";

// Udgivet og ikke planlagt til senere
export function isLive(a: { status?: string; published_at: string | null }) {
  return (a.status ?? "published") === "published" && !!a.published_at && new Date(a.published_at).getTime() <= Date.now();
}

// Slugs på alle artikler, der er live lige nu. Bruges til at skjule links til planlagte artikler (ellers 404).
export async function liveArticleSlugs(): Promise<Set<string>> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("articles")
    .select("slug")
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .limit(2000);
  return new Set((data ?? []).map((r: { slug: string }) => r.slug));
}

export async function listArticles({ category, limit = 50 }: { category?: string; limit?: number } = {}) {
  const supabase = await createClient();
  let q = supabase
    .from("articles")
    .select(CARD)
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .order("published_at", { ascending: false })
    .limit(limit);
  if (category) q = q.eq("category", category);
  const { data } = await q;
  return (data ?? []) as ArticleCard[];
}

export const getArticle = cache(async (category: string, slug: string) => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("articles")
    .select(
      `${CARD}, body, tags, species_ids, status, seo_title, seo_description, views, useful_count, comment_count,
       author:profiles!articles_author_id_fkey ( username, display_name, avatar_url )`
    )
    .eq("category", category)
    .eq("slug", slug)
    .maybeSingle();
  return (data as unknown as Article) ?? null;
});

// Relaterede: samme kategori, flest fælles arter og tags først, ellers de nyeste
// PostgREST-liste til .or(): {"a","b c"} med citationstegn escaped
const pgList = (xs: (string | number)[]) => `{${xs.map((x) => `"${String(x).replace(/["\\]/g, "\\$&")}"`).join(",")}}`;

// "Læs også": samme kategori først, men også artikler fra andre kategorier med samme tags eller fiskearter
// (fx kystfluer til havørred på havørredsiderne). Pillar-guider vises ikke her.
export async function relatedArticles(a: Article, limit = 3) {
  const supabase = await createClient();
  const ors = [`category.eq.${a.category}`];
  if (a.tags.length) ors.push(`tags.ov.${pgList(a.tags)}`);
  if (a.species_ids.length) ors.push(`species_ids.ov.${pgList(a.species_ids)}`);
  const query = (filter: (q: ReturnType<typeof base>) => ReturnType<typeof base>) => filter(base());
  const base = () =>
    supabase
      .from("articles")
      .select(`${CARD}, tags, species_ids`)
      .eq("status", "published")
      .lte("published_at", new Date().toISOString())
      .neq("id", a.id)
      .eq("is_pillar", false)
      .order("published_at", { ascending: false })
      .limit(60);
  let { data, error } = await query((q) => q.or(ors.join(",")));
  // Afviser databasen filteret (fx et tag med mærkelige tegn), vises bare artikler fra samme kategori
  if (error) ({ data, error } = await query((q) => q.eq("category", a.category)));
  const rows = (data ?? []) as (ArticleCard & { tags: string[]; species_ids: number[] })[];
  const score = (x: (typeof rows)[number]) =>
    x.tags.filter((t) => a.tags.includes(t)).length +
    2 * x.species_ids.filter((s) => a.species_ids.includes(s)).length +
    (x.category === a.category ? 2 : 0);
  return rows
    .map((x, i) => ({ x, s: score(x) * 100 - i }))
    .sort((p, q) => q.s - p.s)
    .slice(0, limit)
    .map(({ x: { tags: _t, species_ids: _s, ...card } }) => card as ArticleCard);
}

// Udgivne artikler ud fra en liste af slugs, i listens rækkefølge (planlagte artikler kommer med af sig selv, når de udgives)
export async function articlesBySlugs(slugs: string[]) {
  if (!slugs.length) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("articles")
    .select(CARD)
    .in("slug", slugs)
    .eq("status", "published")
    .lte("published_at", new Date().toISOString());
  const rows = (data ?? []) as ArticleCard[];
  return slugs.map((s) => rows.find((r) => r.slug === s)).filter((r): r is ArticleCard => !!r);
}

export async function pillarFor(category: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("articles")
    .select(CARD)
    .eq("category", category)
    .eq("is_pillar", true)
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .maybeSingle();
  return (data as ArticleCard) ?? null;
}

// De seneste offentlige fangster med billede af artiklens arter
export type CatchThumb = { id: string; image: string; species: string | null; username: string | null };
export async function latestCatches(speciesIds: number[], limit = 6): Promise<CatchThumb[]> {
  if (speciesIds.length === 0) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("posts")
    .select("id, species:species!posts_species_id_fkey ( name ), author:profiles!posts_user_id_fkey ( username ), post_images ( storage_path, position )")
    .in("species_id", speciesIds)
    .eq("visibility", "public")
    .is("group_id", null)
    .order("created_at", { ascending: false })
    .limit(limit * 3);
  type Raw = {
    id: string;
    species: { name: string } | null;
    author: { username: string } | null;
    post_images: { storage_path: string; position: number }[] | null;
  };
  return ((data ?? []) as unknown as Raw[])
    .filter((p) => (p.post_images ?? []).length > 0)
    .slice(0, limit)
    .map((p) => {
      const first = [...p.post_images!].sort((x, y) => x.position - y.position)[0];
      return { id: p.id, image: postImageUrl(first.storage_path), species: p.species?.name ?? null, username: p.author?.username ?? null };
    });
}
