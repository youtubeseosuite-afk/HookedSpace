// src/app/sitemap.ts
// OPDATERET (offentlige opslag, offentlige grupper og /grupper kommer med). fiskoman.dk/sitemap.xml til Google: de faste offentlige sider,
// Fiskeskolen med emnerne, alle udgivne artikler, alle godkendte virksomhedssider, offentlige grupper og offentlige opslag.
// Hentes med den offentlige nøgle (som en gæst), så kun det, alle må se, kommer med.
// Bygges ved hvert kald uden cache, så nye artikler kommer med med det samme (den gamle timecache viste forældede data).

import { GREJ_PRODUCTS } from "@/lib/grej-products";
import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { ARTICLE_CATEGORIES, articlePath } from "@/lib/article-options";
import { FISHING_SPOTS } from "@/lib/fishing-spots";

export const dynamic = "force-dynamic";

const SITE = "https://fiskoman.dk";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const pages: MetadataRoute.Sitemap = [
    { url: `${SITE}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE}/fiskeskole`, changeFrequency: "daily", priority: 0.9 },
    ...ARTICLE_CATEGORIES.map((c) => ({ url: `${SITE}/fiskeskole/${c.key}`, changeFrequency: "weekly" as const, priority: 0.8 })),
    { url: `${SITE}/vejr`, changeFrequency: "hourly", priority: 0.7 },
    ...GREJ_PRODUCTS.map((p) => ({ url: `${SITE}/grej/${p.slug}`, changeFrequency: "daily" as const, priority: 0.5 })),
    ...FISHING_SPOTS.map((s) => ({ url: `${SITE}/vejr/${s.slug}`, changeFrequency: "hourly" as const, priority: 0.5 })),
    { url: `${SITE}/grupper`, changeFrequency: "daily", priority: 0.5 },
    { url: `${SITE}/auktioner`, changeFrequency: "hourly", priority: 0.6 },
    { url: `${SITE}/virksomheder`, changeFrequency: "daily", priority: 0.7 },
    { url: `${SITE}/erhverv`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE}/support`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${SITE}/regler`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE}/privatliv`, changeFrequency: "yearly", priority: 0.2 },
  ];

  try {
    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      auth: { persistSession: false },
      global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
    });
    const { data } = await supabase
      .from("articles")
      .select("slug, category, is_pillar, updated_at")
      .eq("status", "published")
      .lte("published_at", now.toISOString())
      .order("published_at", { ascending: false })
      .limit(5000);
    for (const a of data ?? []) {
      pages.push({
        url: `${SITE}${articlePath(a)}`,
        lastModified: a.updated_at,
        changeFrequency: "monthly",
        priority: a.is_pillar ? 0.9 : 0.7,
      });
    }

    const { data: biz } = await supabase
      .from("businesses")
      .select("slug, approved_at")
      .eq("status", "approved")
      .limit(5000);
    for (const b of biz ?? []) {
      pages.push({ url: `${SITE}/v/${b.slug}`, lastModified: b.approved_at ?? undefined, changeFrequency: "weekly", priority: 0.6 });
    }

    const { data: groups } = await supabase
      .from("groups")
      .select("slug, created_at")
      .eq("privacy", "public")
      .limit(5000);
    for (const g of groups ?? []) {
      pages.push({ url: `${SITE}/g/${g.slug}`, changeFrequency: "daily", priority: 0.4 });
    }

    // Kun offentlige opslag. Opslag i private grupper eller kun for følgere kommer ikke med.
    const { data: posts } = await supabase
      .from("posts")
      .select("id, created_at")
      .eq("visibility", "public")
      .is("group_id", null)
      .order("created_at", { ascending: false })
      .limit(5000);
    for (const p of posts ?? []) {
      pages.push({ url: `${SITE}/p/${p.id}`, lastModified: p.created_at, changeFrequency: "monthly", priority: 0.3 });
    }
  } catch {
    // Databasen svarer ikke: send de faste sider
  }
  return pages;
}
