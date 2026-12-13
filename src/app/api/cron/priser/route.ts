// src/app/api/cron/priser/route.ts
// NY FIL. Henter aktuelle priser fra Nordic Anglers for alle produkter, der bruges med {{pris:...}} i Fiskeskole-artikler
// (udgivne og planlagte), og gemmer dem i affiliate_prices. Rydder derefter cachen for de artikler, der bruger priserne.
// Kaldes af Vercel Cron hver morgen (se vercel.json). Kræver CRON_SECRET som de andre cron-jobs.

import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { articlePath } from "@/lib/article-options";
import { priceHandles } from "@/lib/affiliate-prices";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const SHOP = "nordicanglers.com";

type ShopifyVariant = { title: string; price: number; compare_at_price: number | null; available: boolean };

async function fetchProduct(handle: string): Promise<ShopifyVariant[] | null> {
  try {
    const res = await fetch(`https://${SHOP}/products/${handle}.js`, {
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
      headers: { "user-agent": "FiskoMan prisopdatering (fiskoman.dk)" },
    });
    if (!res.ok) return null;
    const j = (await res.json()) as { variants?: ShopifyVariant[] };
    return j.variants ?? null;
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Ikke tilladt" }, { status: 401 });
  }
  const db = createAdminClient();
  const { data: articles, error } = await db
    .from("articles")
    .select("slug, category, body")
    .eq("status", "published") // planlagte artikler har også status published (med en fremtidig dato)
    .ilike("body", "%{{pris:%");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const handles = [...new Set((articles ?? []).flatMap((a) => priceHandles(a.body ?? "")))];
  const now = new Date().toISOString();
  const rows: Record<string, unknown>[] = [];
  const missing: string[] = [];
  for (let i = 0; i < handles.length; i += 5) {
    const batch = handles.slice(i, i + 5);
    const results = await Promise.all(batch.map(fetchProduct));
    batch.forEach((handle, k) => {
      const variants = results[k];
      if (!variants?.length) return void missing.push(handle);
      for (const v of variants) {
        rows.push({
          shop: SHOP,
          handle,
          variant: v.title === "Default Title" ? "standard" : v.title,
          price: v.price / 100, // Shopify .js giver prisen i øre
          compare_at: v.compare_at_price ? v.compare_at_price / 100 : null,
          available: !!v.available,
          checked_at: now,
        });
      }
    });
  }
  if (rows.length) {
    const { error: upErr } = await db.from("affiliate_prices").upsert(rows, { onConflict: "shop,handle,variant" });
    if (upErr) return NextResponse.json({ error: upErr.message }, { status: 500 });
  }
  for (const a of articles ?? []) revalidatePath(articlePath(a));
  return NextResponse.json({ products: handles.length, variants: rows.length, missing });
}
