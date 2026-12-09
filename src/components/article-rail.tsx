// src/components/article-rail.tsx
// NY FIL. Højre sidebar under GrejAuktionen: de 10 nyeste udgivne artikler fra Fiskeskolen med lille billede,
// kategori og titel. Kun tablet og desktop (sidebaren er skjult på mobil).

import Link from "next/link";
import { BookOpen, ImageOff } from "lucide-react";
import { listArticles } from "@/lib/articles";
import { articleCategory, articleImageUrl, articlePath } from "@/lib/article-options";

export default async function ArticleRail() {
  const articles = await listArticles({ limit: 10 });
  if (articles.length === 0) return null;

  return (
    <section className="border-t border-mist-100 p-4">
      <h2 className="flex items-center gap-2 font-bold text-deep-950">
        <BookOpen className="h-5 w-5 text-lure-500" aria-hidden /> Fiskeskolen
      </h2>
      <p className="mb-3 text-xs text-deep-700">Nyeste artikler og guides</p>

      <ul className="space-y-2.5">
        {articles.map((a) => (
          <li key={a.id}>
            <Link href={articlePath(a)} className="group flex items-start gap-2.5">
              <span className="h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-mist-100">
                {a.cover_path ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={articleImageUrl(a.cover_path)} alt={a.cover_alt || a.title} loading="lazy" className="h-full w-full object-cover transition group-hover:opacity-90" />
                ) : (
                  <span className="flex h-full w-full items-center justify-center text-deep-700/40">
                    <ImageOff className="h-4 w-4" aria-hidden />
                  </span>
                )}
              </span>
              <span className="min-w-0">
                <span className="block text-[10px] font-bold uppercase tracking-wide text-lure-500">
                  {articleCategory(a.category)?.label ?? "Fiskeskolen"}
                </span>
                <span className="line-clamp-2 text-sm font-semibold leading-snug text-deep-950 group-hover:underline">{a.title}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <Link href="/fiskeskole" className="mt-4 block text-center text-sm font-medium text-deep-700 hover:underline">
        Se alle artikler
      </Link>
    </section>
  );
}
