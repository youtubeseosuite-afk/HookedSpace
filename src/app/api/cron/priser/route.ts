// src/app/api/cron/priser/route.ts
// NY FIL. Henter aktuelle priser fra Nordic Anglers for alle produkter, der bruges med {{pris:...}} i Fiskeskole-artikler
// (udgivne og planlagte), og gemmer dem i affiliate_prices. Rydder derefter cachen for de artikler, der bruger priserne.
// Kaldes af Vercel Cron hver morgen (se vercel.json). Kræver CRON_SECRET som de andre cron-jobs.

import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { articlePath } from "@/lib/article-options";
import { priceHandles } from "@/lib/affiliate-prices";
import { getCurrentProfile } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const SHOP = "nordicanglers.com";

// Priserne hentes fra /products/<handle>.json, som altid giver butikkens grundvaluta (DKK) med price_currency.
// /products/<handle>.js giver derimod prisen i den valuta, der passer til landet, hvor serveren står
// (Vercel i London gav britiske pund, så alle priser blev ca. 8,5 gange for lave). .js bruges derfor kun til lagerstatus.
type JsonVariant = { id: number; title: string; price: string; compare_at_price: string | null; price_currency?: string };
type JsVariant = { id: number; available: boolean };
type Variant = { title: string; price: number; compare_at: number | null; available: boolean };

const HEADERS = {
  "user-agent": "FiskoMan prisopdatering (fiskoman.dk)",
  cookie: "localization=DK; cart_currency=DKK",
};

async function getJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(15000), headers: HEADERS });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

async function fetchProduct(handle: string): Promise<Variant[] | null> {
  const [json, js] = await Promise.all([
    getJson<{ product?: { variants?: JsonVariant[] } }>(`https://${SHOP}/products/${handle}.json`),
    getJson<{ variants?: JsVariant[] }>(`https://${SHOP}/products/${handle}.js`),
  ]);
  const variants = json?.product?.variants;
  if (!variants?.length || !js?.variants?.length) return null;
  // Sikkerhed: gem aldrig en pris, der ikke er i danske kroner
  if (variants.some((v) => v.price_currency && v.price_currency.toUpperCase() !== "DKK")) return null;
  const available = new Map(js.variants.map((v) => [v.id, !!v.available]));
  const out: Variant[] = [];
  for (const v of variants) {
    const price = Number(v.price);
    if (!Number.isFinite(price) || price <= 0) return null;
    const compare = v.compare_at_price ? Number(v.compare_at_price) : NaN;
    out.push({
      title: v.title,
      price,
      compare_at: Number.isFinite(compare) && compare > 0 ? compare : null,
      available: available.get(v.id) ?? false,
    });
  }
  return out;
}

export async function GET(request: Request) {
  // Vercel Cron bruger CRON_SECRET. En platform-admin kan også køre den ved at åbne /api/cron/priser i browseren, mens han er logget ind.
  const secret = process.env.CRON_SECRET;
  const db = createAdminClient();
  const byCron = !!secret && request.headers.get("authorization") === `Bearer ${secret}`;
  if (!byCron) {
    const { userId } = await getCurrentProfile();
    const isAdmin = userId ? !!(await db.from("site_admins").select("user_id").eq("user_id", userId).maybeSingle()).data : false;
    if (!isAdmin) return NextResponse.json({ error: "Ikke tilladt" }, { status: 401 });
  }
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
          price: v.price, // kroner fra .json (ikke øre)
          compare_at: v.compare_at,
          available: v.available,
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
