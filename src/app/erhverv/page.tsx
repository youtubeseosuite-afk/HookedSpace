// src/app/erhverv/page.tsx
// NY FIL. Salgsside til virksomheder: put & take-søer, grejbutikker, foreninger og fiskeguider.
// Forklarer hvad de får (gratis side, følgere, opslag, statistik) og sender videre til /erhverv/start.
// Offentlig og kan findes på Google.

import type { Metadata } from "next";
import Link from "next/link";
import { BarChart3, Bell, Building2, Fish, MapPin, Megaphone, Store, Users } from "lucide-react";
import { LogoBadge } from "@/components/logo";
import { OG_VERSION } from "@/lib/og-version";

const title = "FiskoMan for virksomheder – nå lystfiskerne i dit område";
const description =
  "Gratis virksomhedsside for put & take-søer, grejbutikker, foreninger og fiskeguider. Få følgere, del opslag i feedet og se hvor mange der besøger jer.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/erhverv" },
  openGraph: {
    type: "website",
    siteName: "FiskoMan",
    locale: "da_DK",
    url: "/erhverv",
    title,
    description,
    images: [{ url: `/og/inviter?v=${OG_VERSION}`, width: 1200, height: 630, alt: "FiskoMan" }],
  },
};

const FOR_WHO = [
  { icon: Fish, title: "Put & Take-søer", text: "Vis jeres søer, priser og åbningstider – og se gæsternes fangster." },
  { icon: Store, title: "Grejbutikker", text: "Fortæl om nyheder og tilbud til lystfiskere i jeres område." },
  { icon: Users, title: "Foreninger", text: "Find nye medlemmer og del arrangementer og fangster." },
  { icon: MapPin, title: "Fiskeguider og ture", text: "Vis jeres ture og få kunder, der allerede er fiskeinteresserede." },
];

const FEATURES = [
  { icon: Building2, title: "Jeres egen side", text: "Logo, coverbillede, beskrivelse, adresse, åbningstider og kontakt – samlet ét sted." },
  { icon: Bell, title: "Følgere", text: "Lystfiskere kan følge jer og se jeres opslag i deres feed." },
  { icon: Megaphone, title: "Opslag som virksomhed", text: "Del nyheder, udsætninger, tilbud og fangster under jeres eget navn." },
  { icon: BarChart3, title: "Statistik", text: "Se hvor mange der besøger siden og klikker på jeres hjemmeside og telefon." },
];

const STEPS = [
  { title: "Opret en konto", text: "Med mail eller Google. Det er den, du logger ind med og styrer siden fra." },
  { title: "Udfyld virksomhedens oplysninger", text: "Navn, type, CVR, adresse og kontakt. Det tager et par minutter." },
  { title: "Vi godkender siden", text: "Vi tjekker oplysningerne, og du får besked på mail, når siden er synlig." },
];

export default function ErhvervPage() {
  return (
    <main className="min-h-dvh bg-mist-50">
      {/* Top */}
      <section className="bg-deep-900 px-4 pb-16 pt-10 text-center sm:pt-16">
        <Link href="/" className="inline-flex items-center gap-2">
          <LogoBadge size="md" />
          <span className="text-lg font-bold text-mist-50">FiskoMan</span>
        </Link>
        <p className="mt-10 text-sm font-semibold uppercase tracking-wide text-lure-400">For virksomheder og foreninger</p>
        <h1 className="mx-auto mt-2 max-w-2xl text-3xl font-bold leading-tight text-mist-50 sm:text-5xl">
          Nå lystfiskerne i jeres område
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-base text-reed-300 sm:text-lg">
          FiskoMan er det sociale netværk for danske lystfiskere. Med en gratis virksomhedsside kan I blive fundet, få følgere og
          dele nyheder direkte i deres feed.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <a
            href="/erhverv/start"
            className="w-full rounded-lg bg-lure-400 px-6 py-3 font-bold text-deep-950 hover:bg-lure-500 sm:w-auto"
          >
            Opret gratis virksomhedsside
          </a>
          <Link href="/feed" className="text-sm font-medium text-reed-300 underline-offset-4 hover:text-mist-50 hover:underline">
            Se hvad lystfiskerne deler →
          </Link>
        </div>
      </section>

      {/* For hvem */}
      <section className="mx-auto max-w-5xl px-4 py-12">
        <h2 className="text-center text-2xl font-bold text-deep-900">Hvem er det for?</h2>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {FOR_WHO.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-mist-100">
              <Icon className="h-6 w-6 text-reed-500" aria-hidden />
              <h3 className="mt-3 font-semibold text-deep-950">{title}</h3>
              <p className="mt-1 text-sm text-deep-700">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Det får I */}
      <section className="bg-white px-4 py-12">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-center text-2xl font-bold text-deep-900">Det får I – gratis</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="flex gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-deep-900 text-lure-400">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <div>
                  <h3 className="font-semibold text-deep-950">{title}</h3>
                  <p className="mt-0.5 text-sm text-deep-700">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Sådan */}
      <section className="mx-auto max-w-3xl px-4 py-12">
        <h2 className="text-center text-2xl font-bold text-deep-900">Sådan kommer I i gang</h2>
        <ol className="mt-6 space-y-4">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-mist-100">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-lure-400 font-bold text-deep-950">
                {i + 1}
              </span>
              <div>
                <h3 className="font-semibold text-deep-950">{s.title}</h3>
                <p className="mt-0.5 text-sm text-deep-700">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-8 text-center">
          <a
            href="/erhverv/start"
            className="inline-block rounded-lg bg-deep-900 px-6 py-3 font-bold text-white hover:bg-deep-800"
          >
            Opret gratis virksomhedsside
          </a>
          <p className="mt-3 text-sm text-deep-700">
            Spørgsmål? Skriv til{" "}
            <a href="mailto:mick@fiskoman.dk" className="font-medium text-deep-950 underline-offset-2 hover:underline">
              mick@fiskoman.dk
            </a>
          </p>
        </div>
      </section>
    </main>
  );
}
