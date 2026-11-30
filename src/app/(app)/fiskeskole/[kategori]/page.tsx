// src/app/(app)/fiskeskole/[kategori]/page.tsx
// NY FIL. En kategori i Fiskeskolen (fx Havørredfiskeri): den store guide øverst og alle artikler, kan filtreres på niveau.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ARTICLE_CATEGORIES, ARTICLE_LEVELS, articleCategory } from "@/lib/article-options";
import { listArticles } from "@/lib/articles";
import ArticleCard from "@/components/article-card";
import Breadcrumbs, { JsonLd } from "../breadcrumbs";

type Params = { kategori: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { kategori } = await params;
  const c = articleCategory(kategori);
  if (!c) return { title: "Fiskeskolen" };
  const title = `${c.label}: guides og tips`;
  return {
    title,
    description: c.description,
    alternates: { canonical: `/fiskeskole/${c.key}` },
    openGraph: { title: `${title} – FiskoMan`, description: c.description, url: `/fiskeskole/${c.key}`, siteName: "FiskoMan", type: "website" },
  };
}

export default async function CategoryPage({ params, searchParams }: { params: Promise<Params>; searchParams: Promise<{ niveau?: string }> }) {
  const [{ kategori }, sp] = await Promise.all([params, searchParams]);
  const c = articleCategory(kategori);
  if (!c) notFound();
  const level = ARTICLE_LEVELS.find((l) => l.key === sp.niveau)?.key ?? null;

  const articles = await listArticles({ category: c.key, limit: 200 });
  const pillar = articles.find((a) => a.is_pillar) ?? null;
  const rest = articles.filter((a) => a !== pillar && (!level || a.level === level));

  const chip = (active: boolean) =>
    `shrink-0 rounded-full px-3 py-1 text-sm font-medium ring-1 ${active ? "bg-deep-900 text-white ring-deep-900" : "bg-white text-deep-800 ring-mist-100 hover:ring-deep-700"}`;

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:py-8">
      <Breadcrumbs items={[{ label: c.label, href: `/fiskeskole/${c.key}` }]} />
      <header>
        <h1 className="text-3xl font-bold text-deep-950 sm:text-4xl">{c.label}</h1>
        <p className="mt-2 max-w-2xl text-deep-800">{c.description}</p>
      </header>

      {pillar && !level && <ArticleCard a={pillar} showCategory={false} large />}

      {articles.length > 1 && (
        <nav aria-label="Niveau" className="flex gap-2 overflow-x-auto pb-1">
          <Link href={`/fiskeskole/${c.key}`} className={chip(!level)} scroll={false}>
            Alle
          </Link>
          {ARTICLE_LEVELS.map((l) => (
            <Link key={l.key} href={`/fiskeskole/${c.key}?niveau=${l.key}`} className={chip(level === l.key)} scroll={false}>
              {l.label}
            </Link>
          ))}
        </nav>
      )}

      {rest.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((a) => (
            <ArticleCard key={a.id} a={a} showCategory={false} />
          ))}
        </div>
      ) : (
        !pillar && (
          <p className="rounded-2xl bg-white p-6 text-center text-sm text-deep-800 shadow-sm ring-1 ring-mist-100">
            {level ? "Ingen artikler på dette niveau endnu." : "De første artikler om emnet er på vej."}
          </p>
        )
      )}

      <section aria-label="Andre emner" className="border-t border-mist-100 pt-5">
        <p className="mb-2 text-sm font-semibold text-deep-900">Andre emner i Fiskeskolen</p>
        <div className="flex flex-wrap gap-2">
          {ARTICLE_CATEGORIES.filter((x) => x.key !== c.key).map((x) => (
            <Link key={x.key} href={`/fiskeskole/${x.key}`} className={chip(false)}>
              {x.label}
            </Link>
          ))}
        </div>
      </section>

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: c.label,
          description: c.description,
          url: `https://fiskoman.dk/fiskeskole/${c.key}`,
          mainEntity: {
            "@type": "ItemList",
            itemListElement: articles.map((a, i) => ({
              "@type": "ListItem",
              position: i + 1,
              url: `https://fiskoman.dk/fiskeskole/${a.category}/${a.slug}`,
              name: a.title,
            })),
          },
        }}
      />
    </main>
  );
}
