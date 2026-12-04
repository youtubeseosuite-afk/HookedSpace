// src/app/(app)/fiskeskole/page.tsx
// NY FIL. Fiskeskolen: forsiden med de 6 kategorier og de nyeste artikler. Kan ses af alle, også gæster.

import type { Metadata } from "next";
import Link from "next/link";
import { GraduationCap, ChevronRight } from "lucide-react";
import { ARTICLE_CATEGORIES } from "@/lib/article-options";
import { listArticles } from "@/lib/articles";
import ArticleCard from "@/components/article-card";
import { JsonLd } from "./breadcrumbs";

const DESCRIPTION =
  "Lær at fange flere fisk. Guides til havørredfiskeri, fluefiskeri, put & take, geddefiskeri og havfiskeri, skrevet til danske lystfiskere.";

export const metadata: Metadata = {
  title: "Fiskeskolen: guides til lystfiskeri",
  description: DESCRIPTION,
  alternates: { canonical: "/fiskeskole" },
  openGraph: { title: "Fiskeskolen – FiskoMan", description: DESCRIPTION, url: "/fiskeskole", siteName: "FiskoMan", type: "website" },
};

export default async function FiskeskolePage() {
  const articles = await listArticles({ limit: 60 });
  const count = new Map<string, number>();
  for (const a of articles) count.set(a.category, (count.get(a.category) ?? 0) + 1);
  const latest = articles.slice(0, 9);

  return (
    <main className="mx-auto max-w-4xl space-y-8 px-4 py-6 sm:py-8">
      <header className="rounded-3xl bg-deep-900 p-6 text-mist-50 sm:p-8">
        <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-lure-400">
          <GraduationCap className="h-5 w-5" aria-hidden /> Fiskeskolen
        </p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Bliv en bedre lystfisker</h1>
        <p className="mt-2 max-w-2xl text-reed-300">{DESCRIPTION}</p>
      </header>

      <section aria-labelledby="kategorier">
        <h2 id="kategorier" className="mb-3 text-xl font-bold text-deep-950">
          Vælg emne
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {ARTICLE_CATEGORIES.map((c) => (
            <li key={c.key}>
              <Link
                href={`/fiskeskole/${c.key}`}
                className="group flex h-full items-start gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-mist-100 hover:ring-deep-700"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-deep-950 group-hover:underline">{c.label}</p>
                  <p className="mt-0.5 text-sm text-deep-800">{c.description}</p>
                  <p className="mt-1.5 text-xs font-medium text-reed-500">
                    {count.get(c.key) ? `${count.get(c.key)} ${count.get(c.key) === 1 ? "artikel" : "artikler"}` : "Kommer snart"}
                  </p>
                </div>
                <ChevronRight className="mt-1 h-5 w-5 shrink-0 text-deep-700" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="nyeste">
        <h2 id="nyeste" className="mb-3 text-xl font-bold text-deep-950">
          Nyeste artikler
        </h2>
        {latest.length === 0 ? (
          <p className="rounded-2xl bg-white p-6 text-center text-sm text-deep-800 shadow-sm ring-1 ring-mist-100">
            De første artikler er på vej. Kig forbi igen snart.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {latest.map((a) => (
              <ArticleCard key={a.id} a={a} />
            ))}
          </div>
        )}
      </section>

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Fiskeskolen",
          description: DESCRIPTION,
          url: "https://fiskoman.dk/fiskeskole",
          hasPart: ARTICLE_CATEGORIES.map((c) => ({ "@type": "CollectionPage", name: c.label, url: `https://fiskoman.dk/fiskeskole/${c.key}` })),
        }}
      />
    </main>
  );
}
