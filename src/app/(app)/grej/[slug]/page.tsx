// src/app/(app)/grej/[slug]/page.tsx
// NY FIL. Produktside for ét stykke grej (fx et fluesæt): live pris og lager for alle varianter, hvad der følger med,
// vores vurdering ud fra butikkens beskrivelse, fordele og ulemper, alternativer og link tilbage til købsguiden.
// Kan bruges som landingsside fra en købsguide, der annonceres på Google.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, Check, X } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatKr, pickPrice, type PriceRow } from "@/lib/affiliate-prices";
import { GREJ_PRODUCTS, GROUP_LABEL, grejBySlug, partnerUrl } from "@/lib/grej-products";
import Breadcrumbs from "../../fiskeskole/breadcrumbs";

type Params = { slug: string };

export function generateStaticParams() {
  return GREJ_PRODUCTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const p = grejBySlug(slug);
  if (!p) return { title: "Produktet findes ikke", robots: { index: false } };
  const title = `${p.name}: pris, klasser og indhold`;
  const description = `${p.name} – ${p.tag}. Se aktuel pris og lager for alle varianter, hvad der følger med, fordele og ulemper.`;
  return {
    title,
    description,
    alternates: { canonical: `/grej/${p.slug}` },
    openGraph: { title, description, url: `/grej/${p.slug}`, siteName: "FiskoMan", locale: "da_DK", images: [{ url: p.image }] },
  };
}

export default async function GrejPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const p = grejBySlug(slug);
  if (!p) notFound();

  const supabase = await createClient();
  const rows = ((await supabase.from("affiliate_prices").select("handle, variant, price, compare_at, available").eq("handle", p.handle)).data ??
    []) as PriceRow[];
  // Samme sikring som i guiderne: en pris, der afviger vildt fra reserveprisen, vises ikke
  const sane = rows.filter((r) => r.price >= p.fallback * 0.4 && r.price <= p.fallback * 2.5 * 3);
  const best = pickPrice(sane, p.handle);
  const variants = [...sane].sort((a, b) => a.price - b.price);
  const alternatives = GREJ_PRODUCTS.filter((x) => x.group === p.group && x.slug !== p.slug).slice(0, 4);
  const buy = partnerUrl(p.handle);
  const updated = rows.length ? "Prisen opdateres dagligt." : "Prisen er ikke hentet endnu.";

  return (
    <article className="mx-auto max-w-3xl px-4 py-6">
      <Breadcrumbs items={[{ label: p.guide.title, href: p.guide.href }, { label: p.name, href: `/grej/${p.slug}` }]} />

      <p className="mt-4 text-xs text-deep-700">
        Annonce: Siden indeholder affiliate-links. Køber du via et link, får FiskoMan en lille provision. Det koster ikke dig noget ekstra.
      </p>

      <h1 className="mt-3 text-[32px] font-bold leading-tight text-deep-950">{p.name}</h1>
      <p className="mt-1 text-lg text-deep-700">{p.tag.charAt(0).toUpperCase() + p.tag.slice(1)}</p>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <div className="flex items-center justify-center rounded-2xl bg-white p-4 ring-1 ring-mist-100">
          {/* Produktbilledet vises direkte fra butikkens server (Partner-ads tillader ikke, at det gemmes lokalt) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.image} alt={`${p.name}. Foto: Nordic Anglers`} className="max-h-72 w-full object-contain" />
        </div>
        <div className="rounded-2xl bg-white p-5 ring-1 ring-mist-100">
          <p className="text-sm text-deep-700">Pris hos Nordic Anglers</p>
          <p className="mt-1 text-3xl font-bold text-deep-950">
            {best ? `fra ${formatKr(best.price)}` : `fra ${formatKr(p.fallback)}`}
          </p>
          {best && !best.available && <p className="mt-1 text-sm font-medium text-red-700">Udsolgt lige nu</p>}
          {best?.compare_at && best.compare_at > best.price && (
            <p className="mt-1 text-sm text-deep-700">Førpris {formatKr(best.compare_at)}</p>
          )}
          <p className="mt-3 text-sm text-deep-800">{p.spec}</p>
          <a
            href={buy}
            target="_blank"
            rel="sponsored nofollow noopener"
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-lure-400 px-5 py-3 text-[17px] font-semibold text-deep-950 shadow-sm hover:bg-lure-500"
          >
            Se pris hos Nordic Anglers <ExternalLink className="h-4 w-4" aria-hidden />
          </a>
          <p className="mt-2 text-xs text-deep-700">{updated} Tjek altid prisen hos butikken, før du køber.</p>
        </div>
      </div>

      {p.inset && (
        <section className="mt-8">
          <h2 className="text-2xl font-bold text-deep-950">Det følger med</h2>
          <p className="mt-2 text-deep-900">{p.inset}</p>
        </section>
      )}

      <section className="mt-8">
        <h2 className="text-2xl font-bold text-deep-950">Vores vurdering</h2>
        <p className="mt-2 text-deep-900">{p.desc}</p>
        <ul className="mt-4 space-y-2">
          <li className="flex gap-2">
            <Check className="mt-0.5 h-5 w-5 shrink-0 text-reed-500" aria-hidden />
            <span>
              <strong className="font-semibold text-deep-950">Godt:</strong> {p.good}
            </span>
          </li>
          <li className="flex gap-2">
            <X className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden />
            <span>
              <strong className="font-semibold text-deep-950">Mindre godt:</strong> {p.bad}
            </span>
          </li>
        </ul>
        <p className="mt-3 text-sm text-deep-700">Vurderingen bygger på butikkens beskrivelse. Vi har ikke selv testet sættet.</p>
      </section>

      {variants.length > 0 && (
        <section className="mt-8">
          <h2 className="text-2xl font-bold text-deep-950">Alle varianter, pris og lager</h2>
          <div className="mt-3 overflow-x-auto rounded-2xl ring-1 ring-mist-100">
            <table className="w-full bg-white text-left text-sm">
              <thead className="bg-mist-50 text-deep-800">
                <tr>
                  <th className="px-3 py-2 font-semibold">Variant</th>
                  <th className="px-3 py-2 font-semibold">Pris</th>
                  <th className="px-3 py-2 font-semibold">Lager</th>
                </tr>
              </thead>
              <tbody>
                {variants.map((v) => (
                  <tr key={v.variant} className="border-t border-mist-100">
                    <td className="px-3 py-2">{v.variant === "standard" ? "Standard" : v.variant}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{formatKr(v.price)}</td>
                    <td className={`px-3 py-2 ${v.available ? "text-reed-500" : "text-red-700"}`}>{v.available ? "På lager" : "Udsolgt"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <p className="my-8">
        <a
          href={buy}
          target="_blank"
          rel="sponsored nofollow noopener"
          className="inline-flex items-center gap-2 rounded-full bg-lure-400 px-5 py-3 text-[17px] font-semibold text-deep-950 shadow-sm hover:bg-lure-500"
        >
          Se {p.name} hos Nordic Anglers <ExternalLink className="h-4 w-4" aria-hidden />
        </a>
      </p>

      {alternatives.length > 0 && (
        <section className="mt-8">
          <h2 className="text-2xl font-bold text-deep-950">Alternativer: {GROUP_LABEL[p.group] ?? "lignende grej"}</h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {alternatives.map((a) => (
              <li key={a.slug}>
                <Link href={`/grej/${a.slug}`} className="flex gap-3 rounded-2xl bg-white p-3 ring-1 ring-mist-100 hover:ring-deep-700">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={a.image} alt="" className="h-16 w-16 shrink-0 object-contain" />
                  <span>
                    <span className="block font-semibold text-deep-950">{a.name}</span>
                    <span className="block text-sm text-deep-700">{a.tag}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="mt-8 text-deep-900">
        Se alle sættene sammenlignet i guiden til{" "}
        <Link href={p.guide.href} className="font-medium text-deep-700 underline decoration-lure-400 decoration-2 underline-offset-2">
          {p.guide.title.toLowerCase()}
        </Link>
        .
      </p>
    </article>
  );
}
