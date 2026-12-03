// src/app/sitemap.ts
// OPDATERET (virksomheder, /virksomheder og /erhverv). fiskoman.dk/sitemap.xml til Google: de faste offentlige sider, Fiskeskolen med de 5 emner,
// alle udgivne artikler og alle godkendte virksomhedssider.
// Hentes med den offentlige nøgle (som en gæst), så kun det, alle må se, kommer med. Opdateres højst hver time.

import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { ARTICLE_CATEGORIES, articlePath } from "@/lib/article-options";

export const revalidate = 3600;

const SITE = "https://fiskoman.dk";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const pages: MetadataRoute.Sitemap = [
    { url: `${SITE}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE}/fiskeskole`, changeFrequency: "daily", priority: 0.9 },
    ...ARTICLE_CATEGORIES.map((c) => ({ url: `${SITE}/fiskeskole/${c.key}`, changeFrequency: "weekly" as const, priority: 0.8 })),
    { url: `${SITE}/auktioner`, changeFrequency: "hourly", priority: 0.6 },
    { url: `${SITE}/virksomheder`, changeFrequency: "daily", priority: 0.7 },
    { url: `${SITE}/erhverv`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE}/faq`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${SITE}/regler`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE}/privatliv`, changeFrequency: "yearly", priority: 0.2 },
  ];

  try {
    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      auth: { persistSession: false },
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
  } catch {
    // Databasen svarer ikke: send de faste sider
  }
  return pages;
}
