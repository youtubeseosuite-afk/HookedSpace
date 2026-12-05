// src/app/admin/fiskeskole/actions.ts
// OPDATERET (IndexNow: giver Bing besked, når en udgivet artikel gemmes eller flyttes). Kaldes fra artikel-editoren, når en artikel er gemt, udgivet, taget af siden eller slettet.
// Rydder Next's cache for sitemap.xml, Fiskeskolens forside, kategorisiden og selve artiklen,
// så Google og læserne ser ændringen med det samme i stedet for op til en time senere.

"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient, requireSiteAdmin } from "@/lib/supabase/admin";
import { ARTICLE_CATEGORIES, articlePath } from "@/lib/article-options";
import { submitIndexNow } from "@/lib/indexnow";

type Ref = { category: string; slug: string };

const SLUG_RE = /^[a-z0-9-]{1,120}$/;

export async function refreshArticlePages(current: Ref, previous?: Ref | null) {
  await requireSiteAdmin();

  revalidatePath("/sitemap.xml");
  revalidatePath("/fiskeskole");

  const ping: string[] = [];
  for (const ref of [current, previous]) {
    if (!ref) continue;
    if (!ARTICLE_CATEGORIES.some((c) => c.key === ref.category)) continue;
    revalidatePath(`/fiskeskole/${ref.category}`);
    if (SLUG_RE.test(ref.slug)) {
      revalidatePath(articlePath(ref));
      ping.push(articlePath(ref), `/fiskeskole/${ref.category}`);
    }
  }

  // IndexNow kun for artikler, der er live nu. Planlagte artikler sendes af cron-jobbet, når de går live.
  // Er artiklen taget af siden, slettet eller flyttet, sendes adressen også, så Bing opdager ændringen.
  try {
    const { data } = await createAdminClient()
      .from("articles")
      .select("status, published_at")
      .eq("slug", current.slug)
      .maybeSingle();
    const live = !!data && data.status === "published" && !!data.published_at && new Date(data.published_at) <= new Date();
    const wasMoved = !!previous && (previous.slug !== current.slug || previous.category !== current.category);
    if (live || wasMoved || !data) await submitIndexNow([...ping, "/fiskeskole"]);
  } catch {
    // IndexNow må aldrig give fejl i editoren
  }
}
