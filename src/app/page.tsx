// src/app/page.tsx
// OPDATERET (links til Fiskeskolen, kategorier, nyeste artikler og fiskevejr; tidligere: Support i bunden i stedet for FAQ). Offentlig forside for FiskoMan. Loggede brugere sendes direkte til feedet.

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { Camera, Trophy, Users, ShieldCheck, Building2, GraduationCap, CloudSun } from "lucide-react";
import { listArticles } from "@/lib/articles";
import { ARTICLE_CATEGORIES, articlePath } from "@/lib/article-options";
import { FISHING_SPOTS } from "@/lib/fishing-spots";
import { createClient } from "@/lib/supabase/server";
import { LogoBadge } from "@/components/logo";
import { OG_VERSION } from "@/lib/og-version";

// Delings-billede og -tekst. Invitationslinks (/i/brugernavn → /?inviteret=brugernavn) får navnet med.
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ inviteret?: string }>;
}): Promise<Metadata> {
  const { inviteret } = await searchParams;
  const u = inviteret && /^[a-z0-9_]{3,20}$/.test(inviteret) ? inviteret : null;

  let name: string | null = null;
  if (u) {
    const supabase = await createClient();
    const { data } = await supabase.from("profiles").select("username, display_name").eq("username", u).maybeSingle();
    name = data ? (data.display_name ?? data.username) : null;
  }

  const title = name ? `${name} inviterer dig til FiskoMan` : "FiskoMan – Det sociale netværk for lystfiskere";
  const description =
    "Del dine fangster, byg din trofævæg og find fiskemakkere i hele Danmark. Gratis for alle lystfiskere.";
  // Hæv OG_VERSION, når billedets design ændres – så hentes et nyt billede i stedet for det gemte
  const image = { url: u && name ? `/og/inviter?u=${u}&v=${OG_VERSION}` : `/og/inviter?v=${OG_VERSION}`, width: 1200, height: 630, alt: "FiskoMan" };

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/" },
    openGraph: { type: "website", siteName: "FiskoMan", locale: "da_DK", url: u && name ? `/?inviteret=${u}` : "/", title, description, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

const FEATURES = [
  {
    icon: Camera,
    title: "Del dine ture",
    text: "Billeder, historier og fangster fra vandet. Tag dine fiskevenner med i opslaget.",
  },
  {
    icon: Trophy,
    title: "Byg din trofævæg",
    text: "Sæt dine bedste fisk på profilen med art, vægt og længde.",
  },
  {
    icon: Users,
    title: "Find andre fiskere",
    text: "Følg lystfiskere fra din egen by eller fra hele landet.",
  },
  {
    icon: ShieldCheck,
    title: "Dine pladser er dine",
    text: "Vi fjerner GPS-data fra alle billeder, før de bliver gemt. Du bestemmer selv, hvem der ser hvad.",
  },
];

export default async function Home({ searchParams }: { searchParams: Promise<{ inviteret?: string }> }) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims) redirect("/feed");

  // Kom fra et invitationslink (/i/brugernavn)? Mennesker sendes til feedet, hvor velkomst-boksen åbner.
  // Robotter (Facebook m.fl.) bliver her og henter invitationsbilledet.
  const { inviteret } = await searchParams;
  if (inviteret !== undefined) {
    const ua = (await headers()).get("user-agent") ?? "";
    const bot = /bot|crawler|spider|facebookexternalhit|facebot|whatsapp|preview|slurp/i.test(ua);
    if (!bot) redirect(`/feed?inviteret=${encodeURIComponent(inviteret)}`);
  }
  const { data: inviter } =
    inviteret && /^[a-z0-9_]{3,20}$/.test(inviteret)
      ? await supabase.from("profiles").select("username, display_name, avatar_url").eq("username", inviteret).maybeSingle()
      : { data: null };
  const inviterName = inviter ? (inviter.display_name ?? inviter.username) : null;
  const newest = await listArticles({ limit: 6 });
  const popularSpots = ["lillebaelt", "nordfyn-boegebjerg", "aarhus-bugt", "isefjord", "oeresund-helsingoer", "bornholm"]
    .map((slug) => FISHING_SPOTS.find((s) => s.slug === slug))
    .filter((s): s is (typeof FISHING_SPOTS)[number] => !!s);

  return (
    <div className="flex min-h-dvh flex-col">
      {/* Top */}
      <header className="bg-deep-900">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2 font-bold text-mist-50">
            <LogoBadge size="md" />
            FiskoMan
          </Link>
          <Link href="/login" className="rounded-lg px-4 py-2 text-sm font-semibold text-mist-50 hover:bg-deep-800">
            Log ind
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-deep-900 px-4 pb-20 pt-12 text-center sm:pt-20">
        {inviter && inviterName && (
          <Link
            href={`/u/${inviter.username}`}
            className="mx-auto mb-8 flex w-fit items-center gap-3 rounded-full bg-deep-800 py-1.5 pl-1.5 pr-5 text-left text-mist-50 ring-1 ring-deep-700 hover:ring-lure-400"
          >
            {inviter.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={inviter.avatar_url} alt="" className="h-10 w-10 rounded-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-reed-500 font-semibold text-white">
                {inviterName.charAt(0).toUpperCase()}
              </span>
            )}
            <span className="text-sm">
              <b>{inviterName}</b> har inviteret dig til FiskoMan
            </span>
          </Link>
        )}
        <h1 className="mx-auto max-w-3xl text-4xl font-bold leading-tight tracking-tight text-mist-50 sm:text-6xl">
          Det sociale netværk for lystfiskere
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-lg text-reed-300">
          Del dine oplevelser ved vandet, vis dine fangster frem og find andre, der er lige så bidt af det som dig.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/login?opret=1"
            className="w-full rounded-lg bg-lure-400 px-6 py-3 font-semibold text-deep-950 transition hover:bg-lure-500 sm:w-auto"
          >
            Opret gratis profil
          </Link>
          <Link
            href="/login"
            className="w-full rounded-lg px-6 py-3 font-semibold text-mist-50 ring-1 ring-deep-700 transition hover:bg-deep-800 sm:w-auto"
          >
            Jeg har allerede en profil
          </Link>
        </div>
        <Link href="/feed" className="mt-6 inline-block text-sm font-medium text-reed-300 underline-offset-4 hover:text-mist-50 hover:underline">
          Kig dig omkring først – se hvad andre fanger →
        </Link>
      </section>

      {/* Funktioner */}
      <section className="flex-1 px-4 py-16">
        <div className="mx-auto grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-mist-100">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-deep-900 text-lure-400">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <h2 className="mt-4 font-semibold text-deep-950">{title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-deep-700">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Fiskeskolen og fiskevejr: links til indholdet, så både læsere og Google finder det fra forsiden */}
      <section className="px-4 pb-16">
        <div className="mx-auto grid max-w-5xl gap-4 lg:grid-cols-3">
          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-mist-100 lg:col-span-2">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-deep-900 text-lure-400">
                <GraduationCap className="h-5 w-5" aria-hidden />
              </span>
              <h2 className="text-xl font-bold text-deep-950">
                <Link href="/fiskeskole" className="hover:underline">
                  Fiskeskolen
                </Link>
              </h2>
            </div>
            <p className="mt-2 text-sm text-deep-700">Gratis guides til havørred, fluefiskeri, put &amp; take, gedde, havfiskeri og fiskegrej.</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {ARTICLE_CATEGORIES.map((c) => (
                <li key={c.key}>
                  <Link
                    href={`/fiskeskole/${c.key}`}
                    className="inline-block rounded-full bg-mist-50 px-3 py-1.5 text-sm font-medium text-deep-800 ring-1 ring-mist-100 hover:ring-reed-500"
                  >
                    {c.label}
                  </Link>
                </li>
              ))}
            </ul>
            {newest.length > 0 && (
              <>
                <h3 className="mt-6 text-sm font-semibold uppercase tracking-wide text-deep-700">Nyeste artikler</h3>
                <ul className="mt-2 grid gap-x-6 gap-y-2 sm:grid-cols-2">
                  {newest.map((a) => (
                    <li key={a.id}>
                      <Link href={articlePath(a)} className="font-medium text-deep-800 hover:underline">
                        {a.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-mist-100">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-deep-900 text-lure-400">
                <CloudSun className="h-5 w-5" aria-hidden />
              </span>
              <h2 className="text-xl font-bold text-deep-950">
                <Link href="/vejr" className="hover:underline">
                  Fiskevejr
                </Link>
              </h2>
            </div>
            <p className="mt-2 text-sm text-deep-700">Vind, vandstand, strøm og vandtemperatur for {FISHING_SPOTS.length} fiskesteder langs kysten.</p>
            <ul className="mt-4 space-y-2">
              {popularSpots.map((s) => (
                <li key={s.slug}>
                  <Link href={`/vejr/${s.slug}`} className="font-medium text-deep-800 hover:underline">
                    {s.name}
                  </Link>
                </li>
              ))}
            </ul>
            <Link href="/vejr" className="mt-4 inline-block text-sm font-semibold text-deep-700 hover:underline">
              Alle fiskesteder →
            </Link>
          </div>
        </div>
      </section>

      {/* Virksomheder */}
      <section className="px-4 pb-16">
        <div className="mx-auto flex max-w-5xl flex-col gap-4 rounded-2xl bg-deep-900 p-6 text-mist-50 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-deep-800 text-lure-400">
              <Building2 className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <h2 className="font-semibold">Put & Take, grejbutikker, foreninger og fiskeguider</h2>
              <p className="mt-1 text-sm text-reed-300">
                Find steder at fiske og handle – eller opret en gratis side til din egen virksomhed.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
            <Link
              href="/virksomheder"
              className="rounded-lg px-4 py-2.5 text-center text-sm font-semibold ring-1 ring-deep-700 hover:bg-deep-800"
            >
              Se virksomheder
            </Link>
            <Link
              href="/erhverv"
              className="rounded-lg bg-lure-400 px-4 py-2.5 text-center text-sm font-bold text-deep-950 hover:bg-lure-500"
            >
              For virksomheder
            </Link>
          </div>
        </div>
      </section>

      {/* Bund */}
      <footer className="border-t border-mist-100 px-4 py-6">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 text-sm text-deep-700 sm:flex-row">
          <p>© {new Date().getFullYear()} FiskoMan</p>
          <nav className="flex flex-wrap justify-center gap-4">
            <Link href="/fiskeskole" className="hover:underline">
              Fiskeskolen
            </Link>
            <Link href="/vejr" className="hover:underline">
              Fiskevejr
            </Link>
            <Link href="/erhverv" className="hover:underline">
              For virksomheder
            </Link>
            <Link href="/support" className="hover:underline">
              Support
            </Link>
            <Link href="/regler" className="hover:underline">
              Regler
            </Link>
            <Link href="/privatliv" className="hover:underline">
              Privatlivspolitik
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
