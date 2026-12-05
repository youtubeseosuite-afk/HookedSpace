// src/app/(app)/vejr/[spot]/alert-box.tsx
// NY FIL. "Giv mig besked": slå morgen-alarm til/fra for en art på denne plads (tabellen weather_alerts, højst 5).

"use client";

import { useState } from "react";
import Link from "next/link";
import { BellRing } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { SCORE_SPECIES, type ScoreSpecies } from "@/lib/fish-score";

export default function AlertBox({ spot, userId, initial }: { spot: string; userId: string | null; initial: ScoreSpecies[] }) {
  const [on, setOn] = useState<ScoreSpecies[]>(initial);
  const [busy, setBusy] = useState<ScoreSpecies | null>(null);
  const [error, setError] = useState("");

  async function toggle(sp: ScoreSpecies) {
    if (!userId) return;
    setBusy(sp);
    setError("");
    const supabase = createClient();
    const active = on.includes(sp);
    const { error: err } = active
      ? await supabase.from("weather_alerts").delete().eq("user_id", userId).eq("spot", spot).eq("species", sp)
      : await supabase.from("weather_alerts").insert({ user_id: userId, spot, species: sp });
    if (err) setError(active ? "Kunne ikke slå alarmen fra. Prøv igen." : "Du kan højst have 5 alarmer. Slå en anden fra først.");
    else setOn(active ? on.filter((x) => x !== sp) : [...on, sp]);
    setBusy(null);
  }

  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-mist-100" aria-labelledby="alarm">
      <h2 id="alarm" className="flex items-center gap-2 font-bold text-deep-950">
        <BellRing className="h-5 w-5" aria-hidden /> Giv mig besked om godt fiskevejr
      </h2>
      {userId ? (
        <>
          <p className="mt-1 text-sm text-deep-800">Du får en besked om morgenen, når scoren er mindst 70 her i løbet af dagen.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {SCORE_SPECIES.map((sp) => {
              const active = on.includes(sp.key);
              return (
                <button
                  key={sp.key}
                  type="button"
                  onClick={() => toggle(sp.key)}
                  disabled={busy !== null}
                  aria-pressed={active}
                  className={`rounded-full px-4 py-1.5 text-sm font-semibold ring-1 disabled:opacity-60 ${
                    active ? "bg-deep-900 text-mist-50 ring-deep-900" : "bg-white text-deep-800 ring-mist-100 hover:ring-deep-700"
                  }`}
                >
                  {active ? "✓ " : ""}
                  {sp.name}
                </button>
              );
            })}
          </div>
          {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
          <p className="mt-2 text-xs text-reed-500">
            Kræver at notifikationer er slået til under{" "}
            <Link href="/indstillinger" className="underline">
              Indstillinger
            </Link>
            .
          </p>
        </>
      ) : (
        <p className="mt-1 text-sm text-deep-800">
          <Link href="/login" className="font-semibold underline">
            Log ind
          </Link>{" "}
          for at få besked, når der er godt fiskevejr her.
        </p>
      )}
    </section>
  );
}
