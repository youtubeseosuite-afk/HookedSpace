// src/app/(app)/vejr/page.tsx
// NY FIL. Fiskevejr: vælg en kyststrækning eller fjord, eller brug din placering. Kan ses af alle, også gæster.

import type { Metadata } from "next";
import Link from "next/link";
import { CloudSun, ChevronRight } from "lucide-react";
import { FISHING_SPOTS, SPOT_REGIONS } from "@/lib/fishing-spots";
import NearestSpotButton from "./nearest-spot-button";
import SpotMap from "./spot-map";

const DESCRIPTION =
  "Fiskevejr for danske kyster og fjorde: vandstand, strøm, vandtemperatur, vind, lufttryk, sol og måne. Prognoser fra DMI, opdateret hver time.";

export const metadata: Metadata = {
  title: "Fiskevejr: vandstand, strøm og vind ved kysten",
  description: DESCRIPTION,
  alternates: { canonical: "/vejr" },
  openGraph: { title: "Fiskevejr – FiskoMan", description: DESCRIPTION, url: "/vejr", siteName: "FiskoMan", type: "website" },
};

export default function VejrPage() {
  return (
    <main className="mx-auto max-w-4xl space-y-8 px-4 py-6 sm:py-8">
      <header className="rounded-3xl bg-deep-900 p-6 text-mist-50 sm:p-8">
        <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-lure-400">
          <CloudSun className="h-5 w-5" aria-hidden /> Fiskevejr
        </p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Hvordan er vejret ved vandet?</h1>
        <p className="mt-2 max-w-2xl text-reed-300">{DESCRIPTION}</p>
        <div className="mt-5">
          <NearestSpotButton spots={FISHING_SPOTS.map(({ slug, lat, lon }) => ({ slug, lat, lon }))} />
        </div>
      </header>

      <SpotMap spots={FISHING_SPOTS.map(({ slug, name, lat, lon }) => ({ slug, name, lat, lon }))} />

      {SPOT_REGIONS.map((region) => {
        const spots = FISHING_SPOTS.filter((s) => s.region === region);
        if (!spots.length) return null;
        return (
          <section key={region} aria-label={region}>
            <h2 className="mb-3 text-xl font-bold text-deep-950">{region}</h2>
            <ul className="grid gap-2 sm:grid-cols-2">
              {spots.map((s) => (
                <li key={s.slug}>
                  <Link
                    href={`/vejr/${s.slug}`}
                    className="group flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 shadow-sm ring-1 ring-mist-100 hover:ring-deep-700"
                  >
                    <span className="font-semibold text-deep-950 group-hover:underline">{s.name}</span>
                    <ChevronRight className="h-5 w-5 shrink-0 text-deep-700" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      <p className="text-xs text-reed-500">
        Data: DMI (Danmarks Meteorologiske Institut), licens CC BY 4.0. Prognoser kan tage fejl, så tjek altid forholdene på stedet.
      </p>
    </main>
  );
}
