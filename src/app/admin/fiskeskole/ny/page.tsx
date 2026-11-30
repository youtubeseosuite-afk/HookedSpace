// src/app/admin/fiskeskole/ny/page.tsx
// NY FIL. Admin: skriv en ny artikel til Fiskeskolen.

import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { createAdminClient, requireSiteAdmin } from "@/lib/supabase/admin";
import ArticleEditor from "../article-editor";

export const metadata: Metadata = { title: "Ny artikel" };

export default async function NewArticlePage() {
  const admin = await requireSiteAdmin();
  const { data: species } = await createAdminClient().from("species").select("id, name").order("name");
  return (
    <div className="space-y-3">
      <Link href="/admin/fiskeskole" className="inline-flex items-center gap-1 text-sm font-medium text-deep-700 hover:underline">
        <ChevronLeft className="h-4 w-4" aria-hidden /> Alle artikler
      </Link>
      <ArticleEditor initial={null} species={species ?? []} authorId={admin.id} />
    </div>
  );
}
