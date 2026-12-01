// src/app/admin/fiskeskole/ny/page.tsx
// OPDATERET (sender udgivne artikler med til forslag om interne links). Admin: skriv en ny artikel til Fiskeskolen.

import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { createAdminClient, requireSiteAdmin } from "@/lib/supabase/admin";
import ArticleEditor from "../article-editor";
import { articlePath } from "@/lib/article-options";
import type { LinkTarget } from "@/lib/seo-check";

// AI-udkast kan tage op til et minut
export const maxDuration = 300;

export const metadata: Metadata = { title: "Ny artikel" };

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


export default async function NewArticlePage() {
  const admin = await requireSiteAdmin();
  const db = createAdminClient();
  const [{ data: species }, targets] = await Promise.all([db.from("species").select("id, name").order("name"), linkTargets(db)]);
  return (
    <div className="space-y-3">
      <Link href="/admin/fiskeskole" className="inline-flex items-center gap-1 text-sm font-medium text-deep-700 hover:underline">
        <ChevronLeft className="h-4 w-4" aria-hidden /> Alle artikler
      </Link>
      <ArticleEditor initial={null} species={species ?? []} authorId={admin.id} linkTargets={targets} />
    </div>
  );
}
