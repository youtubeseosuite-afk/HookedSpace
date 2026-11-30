// src/app/admin/fiskeskole/[id]/page.tsx
// NY FIL. Admin: redigér en artikel i Fiskeskolen.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { createAdminClient, requireSiteAdmin } from "@/lib/supabase/admin";
import ArticleEditor, { type EditorArticle } from "../article-editor";

export const metadata: Metadata = { title: "Redigér artikel" };

export default async function EditArticlePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const admin = await requireSiteAdmin();
  const db = createAdminClient();
  const [{ data: article }, { data: species }] = await Promise.all([
    db
      .from("articles")
      .select("id, slug, category, title, teaser, body, cover_path, cover_alt, tags, species_ids, level, is_pillar, status, published_at, seo_title, seo_description, author_id")
      .eq("id", id)
      .maybeSingle(),
    db.from("species").select("id, name").order("name"),
  ]);
  if (!article) notFound();
  return (
    <div className="space-y-3">
      <Link href="/admin/fiskeskole" className="inline-flex items-center gap-1 text-sm font-medium text-deep-700 hover:underline">
        <ChevronLeft className="h-4 w-4" aria-hidden /> Alle artikler
      </Link>
      <ArticleEditor key={article.id} initial={article as EditorArticle} species={species ?? []} authorId={article.author_id ?? admin.id} />
    </div>
  );
}
