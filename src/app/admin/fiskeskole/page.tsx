// src/app/admin/fiskeskole/page.tsx
// NY FIL. Admin: alle artikler i Fiskeskolen med status (kladde, udgivet, planlagt), kategori, visninger og "nyttig".

import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Eye, ThumbsUp, MessageCircle, Star, ImageOff } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/admin";
import { ARTICLE_CATEGORIES, articleCategory, articleImageUrl, articlePath } from "@/lib/article-options";
import { dkDateTime } from "../format";

export const metadata: Metadata = { title: "Fiskeskole" };

type Row = {
  id: string;
  slug: string;
  category: string;
  title: string;
  cover_path: string | null;
  is_pillar: boolean;
  status: "draft" | "published";
  published_at: string | null;
  updated_at: string;
  views: number;
  useful_count: number;
  comment_count: number;
  reading_minutes: number | null;
};

export default async function AdminArticlesPage({ searchParams }: { searchParams: Promise<{ kategori?: string }> }) {
  const sp = await searchParams;
  const cat = articleCategory(sp.kategori)?.key ?? null;

  const db = createAdminClient();
  let query = db
    .from("articles")
    .select("id, slug, category, title, cover_path, is_pillar, status, published_at, updated_at, views, useful_count, comment_count, reading_minutes")
    .order("updated_at", { ascending: false })
    .limit(500);
  if (cat) query = query.eq("category", cat);
  const { data } = await query;
  const rows = (data ?? []) as Row[];
  const now = Date.now();
  const state = (r: Row) =>
    r.status === "draft" ? "draft" : r.published_at && new Date(r.published_at).getTime() > now ? "scheduled" : "live";
  const liveCount = rows.filter((r) => state(r) === "live").length;
  const totalViews = rows.reduce((s, r) => s + (r.views ?? 0), 0);

  const chip = (active: boolean) =>
    `shrink-0 rounded-full px-3 py-1 text-sm font-medium ring-1 ${active ? "bg-deep-900 text-white ring-deep-900" : "bg-white text-deep-800 ring-mist-100 hover:ring-deep-700"}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-deep-950">Fiskeskole</h1>
          <p className="text-sm text-deep-700">
            {liveCount} udgivet · {rows.length - liveCount} kladder og planlagte · {totalViews.toLocaleString("da-DK")} visninger
          </p>
        </div>
        <Link href="/admin/fiskeskole/ny" className="flex items-center gap-1.5 rounded-lg bg-deep-900 px-4 py-2 text-sm font-bold text-mist-50 hover:bg-deep-800">
          <Plus className="h-4 w-4" aria-hidden /> Ny artikel
        </Link>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        <Link href="/admin/fiskeskole" className={chip(!cat)}>
          Alle
        </Link>
        {ARTICLE_CATEGORIES.map((c) => (
          <Link key={c.key} href={`/admin/fiskeskole?kategori=${c.key}`} className={chip(cat === c.key)}>
            {c.label}
          </Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <div className="rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-mist-100">
          <p className="font-semibold text-deep-900">Ingen artikler endnu</p>
          <p className="mt-1 text-sm text-deep-700">Start med en pillar-guide for hver kategori, fx &quot;Havørredfiskeri: den store guide&quot;.</p>
        </div>
      ) : (
        <ul className="divide-y divide-mist-100 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-mist-100">
          {rows.map((r) => {
            const s = state(r);
            return (
              <li key={r.id} className="flex items-center gap-3 p-3">
                <Link href={`/admin/fiskeskole/${r.id}`} className="shrink-0">
                  {r.cover_path ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={articleImageUrl(r.cover_path)} alt="" className="h-14 w-24 rounded-lg object-cover" />
                  ) : (
                    <span className="flex h-14 w-24 items-center justify-center rounded-lg bg-mist-100 text-deep-700">
                      <ImageOff className="h-5 w-5" aria-hidden />
                    </span>
                  )}
                </Link>
                <div className="min-w-0 flex-1">
                  <Link href={`/admin/fiskeskole/${r.id}`} className="line-clamp-1 font-semibold text-deep-950 hover:underline">
                    {r.is_pillar && <Star className="mr-1 inline h-4 w-4 fill-lure-400 text-lure-500" aria-label="Pillar-guide" />}
                    {r.title}
                  </Link>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-deep-700">
                    <span
                      className={`rounded-full px-2 py-0.5 font-semibold ${
                        s === "live" ? "bg-reed-500 text-white" : s === "scheduled" ? "bg-lure-400 text-deep-950" : "bg-mist-100 text-deep-800"
                      }`}
                    >
                      {s === "live" ? "Udgivet" : s === "scheduled" ? `Planlagt ${dkDateTime(r.published_at)}` : "Kladde"}
                    </span>
                    <span>{articleCategory(r.category)?.label}</span>
                    {r.reading_minutes ? <span>{r.reading_minutes} min.</span> : null}
                    <span>Rettet {dkDateTime(r.updated_at)}</span>
                  </p>
                </div>
                <div className="hidden shrink-0 items-center gap-4 text-sm text-deep-800 sm:flex">
                  <span className="flex items-center gap-1" title="Visninger">
                    <Eye className="h-4 w-4" aria-hidden /> {r.views.toLocaleString("da-DK")}
                  </span>
                  <span className="flex items-center gap-1" title="Nyttig">
                    <ThumbsUp className="h-4 w-4" aria-hidden /> {r.useful_count}
                  </span>
                  <span className="flex items-center gap-1" title="Kommentarer">
                    <MessageCircle className="h-4 w-4" aria-hidden /> {r.comment_count}
                  </span>
                  {s === "live" && (
                    <a href={articlePath(r)} target="_blank" rel="noreferrer" className="font-medium text-deep-700 hover:underline">
                      Se
                    </a>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
