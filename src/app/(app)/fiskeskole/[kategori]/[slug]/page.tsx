// src/app/(app)/fiskeskole/[kategori]/[slug]/page.tsx
// OPDATERET (boks med fiskevejr-sider til regionale artikler og artikler om vejr og sæson; tidligere: små inviter-venner-bokse til medlemmer, og gæster der kommer via et invitationslink, ser hvem der inviterede). Én artikel i Fiskeskolen: brødkrummer, forsidebillede, indholdsfortegnelse, teksten, seneste fangster af artiklens arter
// og relaterede artikler. Opmærkning til Google: Article, BreadcrumbList og FAQPage (fra "Spørgsmål og svar").
// Admins kan se kladder og planlagte artikler med en markering øverst. Alle andre ser kun udgivne.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { Clock, CalendarDays, ListOrdered, Eye } from "lucide-react";
import {
  ARTICLE_COMMENT_SELECT,
  articleCategory,
  articleImageUrl,
  articlePath,
  faqFromMarkdown,
  levelLabel,
  midCtaHeadingIndex,
  tableOfContents,
  type ArticleComment,
} from "@/lib/article-options";
import { getArticle, isLive, latestCatches, listArticles, liveArticleSlugs, relatedArticles } from "@/lib/articles";
import { getCurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import ArticleBody from "@/components/article-body";
import { fillPrices, priceHandles, type PriceRow } from "@/lib/affiliate-prices";
import ArticleCard from "@/components/article-card";
import Breadcrumbs, { JsonLd } from "../../breadcrumbs";
import ViewCounter from "../../view-counter";
import ArticleActions from "./article-actions";
import ReadTracker from "./read-tracker";
import ArticleComments from "./article-comments";
import { JoinCtaEnd, JoinCtaMid, type Inviter } from "./join-cta";
import { InviteArticleBox, InviteFriendsBox } from "./invite-boxes";
import { articleSpots } from "@/lib/spot-articles";

type Params = { kategori: string; slug: string };

const SITE = "https://fiskoman.dk";

function dkDate(iso: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("da-DK", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Copenhagen" });
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { kategori, slug } = await params;
  const a = await getArticle(kategori, slug);
  if (!a) return { title: "Artiklen findes ikke", robots: { index: false } };
  const title = a.seo_title || a.title;
  const description = a.seo_description || a.teaser || undefined;
  const image = a.cover_path ? articleImageUrl(a.cover_path) : undefined;
  return {
    // absolute: SEO-titlen er skrevet til Google og skal ikke have " · FiskoMan" bagpå, hvis den allerede er lang
    title: title.length > 50 ? { absolute: title } : title,
    description,
    alternates: { canonical: articlePath(a) },
    robots: isLive(a) ? undefined : { index: false, follow: false },
    openGraph: {
      title,
      description,
      type: "article",
      url: articlePath(a),
      siteName: "FiskoMan",
      locale: "da_DK",
      publishedTime: a.published_at ?? undefined,
      modifiedTime: a.updated_at,
      section: articleCategory(a.category)?.label,
      tags: a.tags,
      images: image ? [{ url: image, alt: a.cover_alt ?? a.title }] : undefined,
    },
    twitter: { card: image ? "summary_large_image" : "summary", title, description },
  };
}

export default async function ArticlePage({ params }: { params: Promise<Params> }) {
  const { kategori, slug } = await params;
  const category = articleCategory(kategori);
  if (!category) notFound();
  const [a, { userId, profile }] = await Promise.all([getArticle(category.key, slug), getCurrentProfile()]);
  if (!a) notFound();

  const live = isLive(a);
  const supabase = await createClient();
  const none = Promise.resolve({ data: null, count: null });
  const [related, clusterAll, catches, comments, useful, saved, readRow, readCount, admin] = await Promise.all([
    relatedArticles(a),
    // Pillar-guiden linker til alle udgivne artikler i kategorien, så nye artikler får et link ind med det samme
    a.is_pillar ? listArticles({ category: category.key, limit: 200 }) : Promise.resolve([]),
    latestCatches(a.species_ids),
    supabase.from("article_comments").select(ARTICLE_COMMENT_SELECT).eq("article_id", a.id).order("created_at").limit(300),
    userId ? supabase.from("article_useful").select("article_id").eq("article_id", a.id).eq("user_id", userId).maybeSingle() : none,
    userId ? supabase.from("article_saves").select("article_id").eq("article_id", a.id).eq("user_id", userId).maybeSingle() : none,
    userId ? supabase.from("article_reads").select("article_id").eq("article_id", a.id).eq("user_id", userId).maybeSingle() : none,
    userId ? supabase.from("article_reads").select("article_id", { count: "exact", head: true }).eq("user_id", userId) : none,
    userId ? supabase.rpc("is_site_admin", { uid: userId }) : Promise.resolve({ data: false }),
  ]);
  // Levende priser i købsguider ({{pris:...}} i teksten). Fejler hentningen, bruges reserveprisen i koden.
  const handles = priceHandles(a.body);
  const prices: PriceRow[] = handles.length
    ? (((await supabase.from("affiliate_prices").select("handle, variant, price, compare_at, available").in("handle", handles)).data ?? []) as PriceRow[])
    : [];
  // Teksten med priserne sat ind bruges alle steder, så koder aldrig vises i indholdsfortegnelse, FAQ-data eller brødtekst
  const body = fillPrices(a.body, prices);
  const toc = tableOfContents(body);
  // Gæster ser en opfordring til at blive medlem midt i artiklen (kun i udgivne artikler)
  const guestCta = !userId && live;
  // Medlemmer ser i stedet små bokse, hvor de kan invitere fiskevenner (kræver brugernavn til invitationslinket)
  const memberInvite = !!userId && live && !!profile?.username;
  const midCta = guestCta || memberInvite ? midCtaHeadingIndex(body) : null;
  // Kom gæsten via et invitationslink? (cookien sættes af /i/brugernavn)
  let inviter: Inviter | null = null;
  if (guestCta) {
    const ref = (await cookies()).get("fm_ref")?.value;
    if (ref && /^[a-z0-9_]{3,20}$/.test(ref)) {
      const { data: p } = await supabase.from("profiles").select("username, display_name, avatar_url").eq("username", ref).maybeSingle();
      if (p) inviter = { name: p.display_name ?? p.username, avatar_url: p.avatar_url };
    }
  }
  const midNode = guestCta ? (
    <JoinCtaMid category={category.key} path={articlePath(a)} inviter={inviter} />
  ) : memberInvite ? (
    <InviteArticleBox username={profile!.username!} path={articlePath(a)} title={a.title} category={category.key} />
  ) : null;
  const faq = faqFromMarkdown(body);
  const level = levelLabel(a.level);
  const cover = a.cover_path ? articleImageUrl(a.cover_path) : null;
  const authorName = a.author?.display_name ?? a.author?.username ?? "FiskoMan";
  const updatedLater = a.published_at && new Date(a.updated_at).getTime() - new Date(a.published_at).getTime() > 24 * 3600 * 1000;

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 sm:py-8">
      {live && <ViewCounter articleId={a.id} />}

      {!live && (
        <p className="mb-4 rounded-xl bg-lure-400 px-4 py-2 text-sm font-semibold text-deep-950">
          {a.status === "draft" ? "Kladde" : `Planlagt til ${dkDate(a.published_at)}`}: kun admins kan se artiklen.{" "}
          <Link href={`/admin/fiskeskole/${a.id}`} className="underline">
            Redigér
          </Link>
        </p>
      )}

      <Breadcrumbs
        items={[
          { label: category.label, href: `/fiskeskole/${category.key}` },
          { label: a.title, href: articlePath(a) },
        ]}
      />

      <article className="mt-4">
        <header>
          <h1 className="text-3xl font-bold leading-tight text-deep-950 sm:text-4xl">{a.title}</h1>
          {a.teaser && <p className="mt-3 text-xl leading-relaxed text-deep-800">{a.teaser}</p>}
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-deep-700">
            {a.author?.username ? (
              <Link href={`/u/${a.author.username}`} className="flex items-center gap-2 font-medium text-deep-900 hover:underline">
                {a.author.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={a.author.avatar_url} alt="" className="h-7 w-7 rounded-full object-cover" referrerPolicy="no-referrer" />
                ) : null}
                {authorName}
              </Link>
            ) : (
              <span className="font-medium text-deep-900">{authorName}</span>
            )}
            <span className="flex items-center gap-1">
              <CalendarDays className="h-4 w-4" aria-hidden />
              <time dateTime={a.published_at ?? undefined}>{dkDate(a.published_at)}</time>
              {updatedLater && <span>· opdateret {dkDate(a.updated_at)}</span>}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="h-4 w-4" aria-hidden /> {a.reading_minutes} min. læsning
            </span>
            {level && <span className="rounded-full bg-mist-100 px-2.5 py-0.5 font-medium text-deep-800">{level}</span>}
            {a.views > 0 && (
              <span className="flex items-center gap-1">
                <Eye className="h-4 w-4" aria-hidden /> {a.views.toLocaleString("da-DK")}
              </span>
            )}
          </div>
        </header>

        {cover && (
          <figure className="mt-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cover} alt={a.cover_alt ?? ""} className="aspect-[16/9] w-full rounded-2xl object-cover" fetchPriority="high" />
          </figure>
        )}

        {toc.length >= 3 && (
          <nav aria-labelledby="toc" className="mt-6 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-mist-100">
            <details open className="group">
              <summary id="toc" className="flex cursor-pointer list-none items-center gap-2 font-semibold text-deep-950">
                <ListOrdered className="h-4 w-4" aria-hidden /> Indhold
                <span className="ml-auto text-xs font-normal text-deep-700 group-open:hidden">Vis</span>
              </summary>
              <ol className="mt-2 list-decimal space-y-1 pl-6 text-[17px] marker:text-deep-700">
                {toc.map((h) => (
                  <li key={h.id}>
                    <a href={`#${h.id}`} className="text-deep-800 hover:text-deep-950 hover:underline">
                      {h.text}
                    </a>
                  </li>
                ))}
              </ol>
            </details>
          </nav>
        )}

        <div className="mt-6">
          <ArticleBody
            markdown={body}
            liveSlugs={await liveArticleSlugs()}
            beforeHeading={midCta !== null && midNode ? { index: midCta, node: midNode } : undefined}
          />
        </div>

        {live && (
          <div className="mt-8">
            <ArticleActions
              articleId={a.id}
              path={articlePath(a)}
              title={a.title}
              viewerId={userId}
              initialUseful={!!useful.data}
              initialUsefulCount={a.useful_count}
              initialSaved={!!saved.data}
            />
          </div>
        )}

        {a.tags.length > 0 && (
          <ul className="mt-8 flex flex-wrap gap-2" aria-label="Emner">
            {a.tags.map((t) => (
              <li key={t} className="rounded-full bg-mist-100 px-3 py-1 text-xs font-medium text-deep-800">
                #{t}
              </li>
            ))}
          </ul>
        )}
      </article>

      {live && (
        <div className="mt-6">
          <ReadTracker
            articleId={a.id}
            viewerId={userId}
            username={profile?.username ?? null}
            initialRead={!!readRow.data}
            initialCount={readCount.count ?? 0}
            minSeconds={Math.min(45, Math.max(10, a.reading_minutes * 15))}
          />
        </div>
      )}

      {guestCta && <JoinCtaEnd path={articlePath(a)} inviter={inviter} />}
      {memberInvite && <InviteFriendsBox username={profile!.username!} />}

      {live && (
        <div className="mt-10">
          <ArticleComments
            articleId={a.id}
            viewerId={userId}
            isAdmin={admin.data === true}
            initial={(comments.data ?? []) as unknown as ArticleComment[]}
          />
        </div>
      )}

      {catches.length > 0 && (
        <section aria-labelledby="fangster" className="mt-10">
          <h2 id="fangster" className="mb-3 text-xl font-bold text-deep-950">
            Seneste fangster fra FiskoMan
          </h2>
          <ul className="grid grid-cols-3 gap-2">
            {catches.map((c) => (
              <li key={c.id}>
                <Link href={`/p/${c.id}`} className="group relative block overflow-hidden rounded-xl bg-mist-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.image} alt={c.species ? `${c.species} fanget af ${c.username ?? "en lystfisker"}` : ""} loading="lazy" className="aspect-square w-full object-cover transition group-hover:scale-105" />
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-deep-950/80 to-transparent px-2 pb-1.5 pt-6 text-xs font-medium text-white">
                    {c.species}
                    {c.username && <span className="block truncate text-[11px] font-normal text-reed-300">@{c.username}</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {a.is_pillar && clusterAll.filter((x) => x.id !== a.id).length > 0 && (
        <section aria-labelledby="alle-artikler" className="mt-10">
          <h2 id="alle-artikler" className="mb-3 text-xl font-bold text-deep-950">
            Alle artikler om {category.label.toLowerCase()}
          </h2>
          <ul className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
            {clusterAll
              .filter((x) => x.id !== a.id)
              .sort((p, q) => p.title.localeCompare(q.title, "da"))
              .map((x) => (
                <li key={x.id}>
                  <Link href={articlePath(x)} className="font-medium text-deep-700 hover:underline">
                    {x.title}
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      )}

      {(() => {
        const { spots, local } = articleSpots(a.slug);
        if (spots.length === 0) return null;
        return (
          <section aria-labelledby="fiskevejr" className="mt-10 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-mist-100">
            <h2 id="fiskevejr" className="text-xl font-bold text-deep-950">
              {local ? "Fiskevejr i området" : "Se fiskevejret på kysten"}
            </h2>
            <p className="mt-1 text-sm text-deep-700">Vind, vandstand, strøm og vandtemperatur de næste dage.</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {spots.map((s) => (
                <li key={s.slug}>
                  <Link
                    href={`/vejr/${s.slug}`}
                    className="inline-block rounded-full bg-mist-50 px-3 py-1.5 text-sm font-medium text-deep-800 ring-1 ring-mist-100 hover:ring-reed-500"
                  >
                    Fiskevejr {s.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/vejr" className="inline-block px-3 py-1.5 text-sm font-medium text-deep-700 hover:underline">
                  Alle fiskesteder →
                </Link>
              </li>
            </ul>
          </section>
        );
      })()}

      {related.length > 0 && (
        <section aria-labelledby="relateret" className="mt-10">
          <h2 id="relateret" className="mb-3 text-xl font-bold text-deep-950">
            Læs også
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {related.map((r) => (
              <ArticleCard key={r.id} a={r} showCategory={r.category !== a.category} />
            ))}
          </div>
        </section>
      )}

      <p className="mt-8 text-sm">
        <Link href={`/fiskeskole/${category.key}`} className="font-medium text-deep-700 hover:underline">
          Alle artikler om {category.label.toLowerCase()}
        </Link>
      </p>

      {live && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Article",
            headline: a.title.slice(0, 110),
            description: a.seo_description || a.teaser || undefined,
            image: cover ? [cover] : undefined,
            datePublished: a.published_at,
            dateModified: a.updated_at,
            inLanguage: "da-DK",
            articleSection: category.label,
            keywords: a.tags.join(", ") || undefined,
            mainEntityOfPage: `${SITE}${articlePath(a)}`,
            author: a.author?.username
              ? { "@type": "Person", name: authorName, url: `${SITE}/u/${a.author.username}` }
              : { "@type": "Organization", name: "FiskoMan", url: SITE },
            publisher: { "@type": "Organization", name: "FiskoMan", url: SITE },
          }}
        />
      )}
      {live && faq.length > 0 && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
          }}
        />
      )}
    </main>
  );
}
