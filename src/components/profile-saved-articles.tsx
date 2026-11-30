// src/components/profile-saved-articles.tsx
// NY FIL. Fanen "Gemt" på din egen profil: de artikler fra Fiskeskolen, du har gemt (nyeste først). Kun du kan se dem.

import Link from "next/link";
import { Bookmark } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import ArticleCard from "@/components/article-card";
import type { ArticleCard as Card } from "@/lib/articles";

export default async function ProfileSavedArticles({ userId }: { userId: string }) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("article_saves")
    .select(
      "created_at, article:articles ( id, slug, category, title, teaser, cover_path, cover_alt, level, is_pillar, reading_minutes, published_at, updated_at )"
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);
  // Artikler, der er taget af siden, kommer tilbage som null
  const articles = ((data ?? []) as unknown as { article: Card | null }[]).map((r) => r.article).filter((a): a is Card => !!a);

  if (articles.length === 0) {
    return (
      <div className="rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-mist-100">
        <Bookmark className="mx-auto h-10 w-10 text-reed-500" aria-hidden />
        <p className="mt-3 font-semibold text-deep-900">Ingen gemte artikler endnu</p>
        <p className="mt-1 text-sm text-deep-700">
          Tryk på Gem under en artikel i{" "}
          <Link href="/fiskeskole" className="font-semibold text-deep-900 underline">
            Fiskeskolen
          </Link>
          , så ligger den klar her.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {articles.map((a) => (
        <ArticleCard key={a.id} a={a} />
      ))}
    </div>
  );
}
