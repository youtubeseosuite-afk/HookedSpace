// src/app/(app)/v/[slug]/business-catches.tsx
// NY FIL. Fangstvæg på virksomhedssiden (put & take, guider, foreninger): månedens største fisk (topliste efter vægt),
// de seneste fangster med billede og knappen "Del din fangst herfra" (samme link som QR-skiltet ved søen).

import Link from "next/link";
import { Camera, Fish, Trophy } from "lucide-react";
import type { BusinessCatch } from "@/lib/business-catches";

const MONTH = new Intl.DateTimeFormat("da-DK", { month: "long", timeZone: "Europe/Copenhagen" });

function num(n: number | null, unit: string) {
  return n == null ? null : `${String(n).replace(".", ",")} ${unit}`;
}

export default function BusinessCatches({
  name,
  slug,
  latest,
  top,
  total,
}: {
  name: string;
  slug: string;
  latest: BusinessCatch[];
  top: BusinessCatch[];
  total: number;
}) {
  const month = MONTH.format(new Date());
  return (
    <section aria-labelledby="fangster" className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-mist-100 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="fangster" className="flex items-center gap-2 font-semibold text-deep-900">
            <Fish className="h-4 w-4" aria-hidden /> Fangster hos {name}
          </h2>
          {total > 0 && (
            <p className="text-sm text-deep-700">
              {total} {total === 1 ? "fangst" : "fangster"} delt på FiskoMan
            </p>
          )}
        </div>
        <Link
          href={`/v/${slug}/fangst`}
          className="flex items-center gap-1.5 rounded-lg bg-lure-400 px-3 py-2 text-sm font-bold text-deep-950 hover:bg-lure-500"
        >
          <Camera className="h-4 w-4" aria-hidden /> Del din fangst herfra
        </Link>
      </div>

      {total === 0 && (
        <p className="mt-4 rounded-xl bg-mist-50 p-4 text-center text-sm text-deep-700">
          Ingen fangster endnu. Har du fanget noget her, så vær den første til at dele den.
        </p>
      )}

      {top.length > 0 && (
        <div className="mt-5">
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-deep-700">
            <Trophy className="h-4 w-4 text-lure-500" aria-hidden /> Største fisk i {month}
          </h3>
          <ol className="divide-y divide-mist-100 rounded-xl ring-1 ring-mist-100">
            {top.map((c, i) => (
              <li key={c.id}>
                <Link href={`/p/${c.id}`} className="flex items-center gap-3 px-3 py-2.5 hover:bg-mist-50">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                      i === 0 ? "bg-lure-400 text-deep-950" : "bg-mist-100 text-deep-800"
                    }`}
                  >
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-deep-950">
                      {[c.species, num(c.weight_kg, "kg"), num(c.length_cm, "cm")].filter(Boolean).join(" · ")}
                    </span>
                    {c.name && <span className="block truncate text-xs text-deep-700">{c.name}</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      )}

      {latest.length > 0 && (
        <div className="mt-5">
          <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-deep-700">Seneste fangster</h3>
          <ul className="grid grid-cols-3 gap-2">
            {latest.map((c) => (
              <li key={c.id}>
                <Link href={`/p/${c.id}`} className="group relative block overflow-hidden rounded-xl bg-mist-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={c.image!}
                    alt={c.species ? `${c.species} fanget hos ${name}` : `Fangst hos ${name}`}
                    loading="lazy"
                    className="aspect-square w-full object-cover transition group-hover:scale-105"
                  />
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-deep-950/80 to-transparent px-2 pb-1.5 pt-6 text-xs font-medium text-white">
                    {[c.species, num(c.weight_kg, "kg")].filter(Boolean).join(" · ")}
                    {c.username && <span className="block truncate text-[11px] font-normal text-reed-300">@{c.username}</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
