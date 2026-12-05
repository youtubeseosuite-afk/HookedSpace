// src/app/(app)/v/[slug]/page.tsx
// OPDATERET (prisliste under "Priser"; fangstvæg for put & take, guider og foreninger). Offentlig virksomhedsside: coverbillede, logo, navn, type, by, følg-knap, kontaktinfo
// (hjemmeside, telefon, mail, kort), beskrivelse, åbningstider og opslag. Kan findes på Google (med LocalBusiness-data).
// Sider, der afventer godkendelse, kan kun ses af virksomhedens egne administratorer (og admin).

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Clock, Globe, Mail, MapPin, Pencil, Phone, PlusCircle, Ticket, Users } from "lucide-react";
import { getPosts } from "@/lib/posts";
import PostCard from "@/components/post-card";
import { getCurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  BUSINESS_COLUMNS,
  businessImageUrl,
  businessTypeLabel,
  websiteHref,
  websiteLabel,
  type Business,
} from "@/lib/business-options";
import { REGIONS } from "@/lib/regions";
import GuestJoinButton from "@/components/guest-join-button";
import BusinessFollow from "./business-follow";
import BusinessCatches from "./business-catches";
import { businessCatches } from "@/lib/business-catches";
import { cleanPriceList, formatPrice } from "@/lib/business-prices";
import { TrackedLink, TrackView } from "./business-tracking";

type Params = { slug: string };

async function getBusiness(slug: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("businesses").select(BUSINESS_COLUMNS).eq("slug", slug).maybeSingle();
  return data as Business | null;
}

function snippet(text: string | null, max = 155) {
  if (!text) return "";
  const t = text.replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const b = await getBusiness(slug);
  if (!b) return { title: "Virksomhed ikke fundet", robots: { index: false } };

  const title = `${b.name} – ${businessTypeLabel(b.type)}${b.city ? ` i ${b.city}` : ""}`;
  const description =
    snippet(b.description) || `${b.name} er en ${businessTypeLabel(b.type).toLowerCase()}${b.city ? ` i ${b.city}` : ""} på FiskoMan.`;
  const image = businessImageUrl(b.cover_path) ?? businessImageUrl(b.logo_path);

  return {
    title,
    description,
    alternates: { canonical: `/v/${b.slug}` },
    robots: { index: b.status === "approved", follow: true },
    openGraph: {
      type: "website",
      siteName: "FiskoMan",
      locale: "da_DK",
      url: `/v/${b.slug}`,
      title,
      description,
      ...(image ? { images: [{ url: image }] } : {}),
    },
  };
}

export default async function BusinessPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const b = await getBusiness(slug);
  if (!b || b.status === "rejected" || b.status === "suspended") notFound();

  const { userId } = await getCurrentProfile();
  const supabase = await createClient();
  const [{ data: member }, { data: follow }] = userId
    ? await Promise.all([
        supabase.from("business_members").select("role").eq("business_id", b.id).eq("user_id", userId).maybeSingle(),
        supabase.from("business_follows").select("user_id").eq("business_id", b.id).eq("user_id", userId).maybeSingle(),
      ])
    : [{ data: null }, { data: null }];
  const isMember = !!member;
  const hasCatches = b.status === "approved" && ["put_take", "guide", "forening"].includes(b.type);
  const [{ posts }, catches, { data: priceRow }] = await Promise.all([
    b.status === "approved" ? getPosts({ businessId: b.id, limit: 20 }) : Promise.resolve({ posts: [] }),
    hasCatches ? businessCatches(b.id) : Promise.resolve(null),
    // Hentes for sig, så siden virker, selv om SQL 039 ikke er kørt endnu
    supabase.from("businesses").select("price_list").eq("id", b.id).maybeSingle(),
  ]);
  const prices = cleanPriceList((priceRow as { price_list?: unknown } | null)?.price_list);

  const logo = businessImageUrl(b.logo_path);
  const cover = businessImageUrl(b.cover_path);
  const region = REGIONS.find((r) => r.key === b.region)?.label;
  const addressLine = [b.address, [b.postal_code, b.city].filter(Boolean).join(" ")].filter(Boolean).join(", ");
  const mapQuery = encodeURIComponent([b.name, addressLine || b.city].filter(Boolean).join(", "));
  const mapHref = `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;
  const site = websiteHref(b.website);

  // Struktureret data til Google (lokal virksomhed)
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": b.type === "grejbutik" ? "SportingGoodsStore" : b.type === "forening" ? "SportsClub" : "LocalBusiness",
    name: b.name,
    description: b.description ?? undefined,
    url: `https://fiskoman.dk/v/${b.slug}`,
    image: cover ?? logo ?? undefined,
    logo: logo ?? undefined,
    telephone: b.phone ?? undefined,
    email: b.email ?? undefined,
    sameAs: site ? [site] : undefined,
    address: addressLine
      ? {
          "@type": "PostalAddress",
          streetAddress: b.address ?? undefined,
          postalCode: b.postal_code ?? undefined,
          addressLocality: b.city ?? undefined,
          addressCountry: "DK",
        }
      : undefined,
  };

  return (
    <main className="mx-auto max-w-2xl space-y-4 px-4 py-6 sm:py-8">
      {b.status === "approved" && <TrackView businessId={b.id} />}
      {b.status === "approved" && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      )}

      {b.status === "pending" && (
        <p className="rounded-xl bg-lure-400/20 px-4 py-3 text-sm text-deep-900 ring-1 ring-lure-400/40">
          Siden afventer godkendelse. Kun I kan se den lige nu.
        </p>
      )}

      {/* Top: cover, logo, navn, følg */}
      <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-mist-100">
        <div className="relative h-36 bg-deep-900 sm:h-48">
          {cover && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover} alt="" className="h-full w-full object-cover" />
          )}
        </div>
        <div className="px-4 pb-4 sm:px-6">
          <div className="-mt-10 flex flex-wrap items-end justify-between gap-3">
            <span className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white text-2xl font-bold text-deep-900 shadow-md ring-4 ring-white">
              {logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logo} alt={`${b.name} logo`} className="h-full w-full object-cover" />
              ) : (
                b.name.charAt(0).toUpperCase()
              )}
            </span>
            <div className="flex items-center gap-2 pb-1">
              {isMember ? (
                <Link
                  href="/virksomhed"
                  className="flex items-center gap-2 rounded-lg bg-mist-100 px-4 py-2 text-sm font-semibold text-deep-900 hover:bg-mist-50"
                >
                  <Pencil className="h-4 w-4" aria-hidden /> Rediger side
                </Link>
              ) : b.status !== "approved" ? null : userId ? (
                <BusinessFollow myId={userId} businessId={b.id} initiallyFollowing={!!follow} />
              ) : (
                <GuestJoinButton label="Følg" reason={`Opret en profil for at følge ${b.name}`} />
              )}
            </div>
          </div>

          <h1 className="mt-3 text-2xl font-bold text-deep-950">{b.name}</h1>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-deep-700">
            <span className="rounded bg-mist-100 px-2 py-0.5 text-xs font-medium text-deep-900">{businessTypeLabel(b.type)}</span>
            {(b.city || region) && (
              <span className="flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" aria-hidden />
                {[b.city, region].filter(Boolean).join(" · ")}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Users className="h-3.5 w-3.5" aria-hidden />
              {b.followers_count} {b.followers_count === 1 ? "følger" : "følgere"}
            </span>
          </p>
        </div>
      </section>

      {/* Kontakt */}
      {(site || b.phone || b.email || addressLine) && (
        <section className="grid gap-2 sm:grid-cols-2">
          {site && (
            <TrackedLink
              businessId={b.id}
              kind="website"
              href={site}
              external
              className="flex items-center gap-3 rounded-xl bg-white p-3 text-sm shadow-sm ring-1 ring-mist-100 hover:bg-mist-50"
            >
              <Globe className="h-5 w-5 shrink-0 text-deep-700" aria-hidden />
              <span className="truncate font-medium text-deep-950">{websiteLabel(b.website)}</span>
            </TrackedLink>
          )}
          {b.phone && (
            <TrackedLink
              businessId={b.id}
              kind="phone"
              href={`tel:${b.phone.replace(/\s/g, "")}`}
              className="flex items-center gap-3 rounded-xl bg-white p-3 text-sm shadow-sm ring-1 ring-mist-100 hover:bg-mist-50"
            >
              <Phone className="h-5 w-5 shrink-0 text-deep-700" aria-hidden />
              <span className="font-medium text-deep-950">{b.phone}</span>
            </TrackedLink>
          )}
          {b.email && (
            <TrackedLink
              businessId={b.id}
              kind="email"
              href={`mailto:${b.email}`}
              className="flex items-center gap-3 rounded-xl bg-white p-3 text-sm shadow-sm ring-1 ring-mist-100 hover:bg-mist-50"
            >
              <Mail className="h-5 w-5 shrink-0 text-deep-700" aria-hidden />
              <span className="truncate font-medium text-deep-950">{b.email}</span>
            </TrackedLink>
          )}
          {(addressLine || b.city) && (
            <TrackedLink
              businessId={b.id}
              kind="map"
              href={mapHref}
              external
              className="flex items-center gap-3 rounded-xl bg-white p-3 text-sm shadow-sm ring-1 ring-mist-100 hover:bg-mist-50"
            >
              <MapPin className="h-5 w-5 shrink-0 text-deep-700" aria-hidden />
              <span className="min-w-0">
                <span className="block truncate font-medium text-deep-950">{addressLine || b.city}</span>
                <span className="block text-xs text-deep-700">Vis på kort</span>
              </span>
            </TrackedLink>
          )}
        </section>
      )}

      {/* Om */}
      {(b.description || b.opening_hours) && (
        <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-mist-100 sm:p-6">
          {b.description && (
            <>
              <h2 className="mb-2 font-semibold text-deep-900">Om {b.name}</h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-deep-800">{b.description}</p>
            </>
          )}
          {b.opening_hours && (
            <div className={b.description ? "mt-5 border-t border-mist-100 pt-4" : ""}>
              <h2 className="mb-2 flex items-center gap-2 font-semibold text-deep-900">
                <Clock className="h-4 w-4" aria-hidden /> Åbningstider
              </h2>
              <p className="whitespace-pre-line text-sm text-deep-800">{b.opening_hours}</p>
            </div>
          )}
        </section>
      )}
      {/* Priser */}
      {prices.length > 0 && (
        <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-mist-100 sm:p-6">
          <h2 className="mb-3 flex items-center gap-2 font-semibold text-deep-900">
            <Ticket className="h-4 w-4" aria-hidden /> Priser
          </h2>
          <ul className="divide-y divide-mist-100">
            {prices.map((p, i) => (
              <li key={i} className="flex items-baseline justify-between gap-4 py-2.5">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-deep-950">{p.label}</p>
                  {p.note && <p className="text-xs text-deep-700">{p.note}</p>}
                </div>
                <p className="shrink-0 text-sm font-semibold text-deep-900">{formatPrice(p.price) || "Efter aftale"}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Fangster hos virksomheden */}
      {catches && <BusinessCatches name={b.name} slug={b.slug!} latest={catches.latest} top={catches.top} total={catches.total} />}

      {/* Opslag */}
      {b.status === "approved" && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-semibold text-deep-900">Opslag</h2>
            {isMember && (
              <Link
                href={`/post/ny?som=${b.id}`}
                className="flex items-center gap-1.5 rounded-lg bg-lure-400 px-3 py-2 text-sm font-bold text-deep-950 hover:bg-lure-500"
              >
                <PlusCircle className="h-4 w-4" aria-hidden /> Lav opslag
              </Link>
            )}
          </div>
          {posts.length === 0 ? (
            <p className="rounded-2xl bg-white p-6 text-center text-sm text-deep-700 shadow-sm ring-1 ring-mist-100">
              {isMember ? "I har ikke lavet nogen opslag endnu. Fortæl om nyheder, udsætninger eller tilbud." : "Ingen opslag endnu."}
            </p>
          ) : (
            posts.map((post) => <PostCard key={post.id} post={post} />)
          )}
        </section>
      )}
    </main>
  );
}
