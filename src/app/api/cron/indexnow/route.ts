// src/app/api/cron/indexnow/route.ts
// NY FIL. Giver Bing besked (IndexNow) om artikler, der er gået live det seneste døgn, fx planlagte artikler kl. 7.
// Kaldes af Vercel Cron hver morgen (se vercel.json). Kræver CRON_SECRET som de andre cron-jobs.

import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { articlePath } from "@/lib/article-options";
import { submitIndexNow } from "@/lib/indexnow";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Ikke tilladt" }, { status: 401 });
  }

  const now = new Date();
  const since = new Date(now.getTime() - 25 * 60 * 60 * 1000); // lidt over et døgn, så intet falder mellem to kørsler
  const { data, error } = await createAdminClient()
    .from("articles")
    .select("slug, category")
    .eq("status", "published")
    .gt("published_at", since.toISOString())
    .lte("published_at", now.toISOString());
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const rows = data ?? [];
  if (rows.length === 0) return NextResponse.json({ sent: 0 });

  // Planlagte artikler bliver ikke gemt igen, når de går live, så cachen ryddes her
  revalidatePath("/sitemap.xml");
  revalidatePath("/fiskeskole");
  const paths = ["/fiskeskole"];
  for (const r of rows) {
    revalidatePath(`/fiskeskole/${r.category}`);
    revalidatePath(articlePath(r));
    paths.push(articlePath(r), `/fiskeskole/${r.category}`);
  }

  const result = await submitIndexNow(paths);
  console.log("indexnow cron", rows.length, result);
  return NextResponse.json({ articles: rows.length, ...result });
}
