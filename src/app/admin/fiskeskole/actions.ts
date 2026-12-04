// src/app/admin/fiskeskole/actions.ts
// NY FIL. Kaldes fra artikel-editoren, når en artikel er gemt, udgivet, taget af siden eller slettet.
// Rydder Next's cache for sitemap.xml, Fiskeskolens forside, kategorisiden og selve artiklen,
// så Google og læserne ser ændringen med det samme i stedet for op til en time senere.

"use server";

import { revalidatePath } from "next/cache";
import { requireSiteAdmin } from "@/lib/supabase/admin";
import { ARTICLE_CATEGORIES, articlePath } from "@/lib/article-options";

type Ref = { category: string; slug: string };

const SLUG_RE = /^[a-z0-9-]{1,120}$/;

export async function refreshArticlePages(current: Ref, previous?: Ref | null) {
  await requireSiteAdmin();

  revalidatePath("/sitemap.xml");
  revalidatePath("/fiskeskole");

  for (const ref of [current, previous]) {
    if (!ref) continue;
    if (!ARTICLE_CATEGORIES.some((c) => c.key === ref.category)) continue;
    revalidatePath(`/fiskeskole/${ref.category}`);
    if (SLUG_RE.test(ref.slug)) revalidatePath(articlePath(ref));
  }
}
