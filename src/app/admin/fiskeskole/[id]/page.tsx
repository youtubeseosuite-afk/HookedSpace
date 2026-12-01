// src/app/admin/fiskeskole/[id]/page.tsx
// OPDATERET (fokusord og forslag til interne links). Admin: redigér en artikel i Fiskeskolen.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { createAdminClient, requireSiteAdmin } from "@/lib/supabase/admin";
import ArticleEditor, { type EditorArticle } from "../article-editor";
import { articlePath } from "@/lib/article-options";
import type { LinkTarget } from "@/lib/seo-check";

// AI-udkast kan tage op til et minut
export const maxDuration = 300;

export const metadata: Metadata = { title: "Redigér artikel" };

// Udgivne artikler til forslag om interne links
async function linkTargets(db: ReturnType<typeof createAdminClient>): Promise<LinkTarget[]> {
  const { data } = await db
    .from("articles")
    .select("id, title, slug, category, is_pillar")
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .order("published_at", { ascending: false })
    .limit(300);
  return (data ?? []).map((a) => ({ id: a.id, title: a.title, path: articlePath(a), category: a.category, is_pillar: a.is_pillar }));
}


export default async function EditArticlePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const admin = await requireSiteAdmin();
  const db = createAdminClient();
  const [{ data: article }, { data: species }, targets] = await Promise.all([
    db
      .from("articles")
      .select("id, slug, category, title, teaser, body, cover_path, cover_alt, tags, species_ids, level, is_pillar, status, published_at, seo_title, seo_description, focus_keyword, author_id")
      .eq("id", id)
      .maybeSingle(),
    db.from("species").select("id, name").order("name"),
    linkTargets(db),
  ]);
  if (!article) notFound();
  return (
    <div className="space-y-3">
      <Link href="/admin/fiskeskole" className="inline-flex items-center gap-1 text-sm font-medium text-deep-700 hover:underline">
        <ChevronLeft className="h-4 w-4" aria-hidden /> Alle artikler
      </Link>
      <ArticleEditor key={article.id} initial={article as EditorArticle} species={species ?? []} authorId={article.author_id ?? admin.id} linkTargets={targets} />
    </div>
  );
}
