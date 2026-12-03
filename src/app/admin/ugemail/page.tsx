// src/app/admin/ugemail/page.tsx
// NY FIL. Admin: "Ugen på FiskoMan". Forhåndsvisning af denne uges mail, antal modtagere med samtykke og testmail til dig selv.
// Mailen sendes automatisk søndag kl. 8 (vinter) / 9 (sommer) til dem, der har sagt ja til nyhedsmails.

import type { Metadata } from "next";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildDigest, digestIsEmpty, renderDigest } from "@/lib/digest";
import TestButton from "./test-button";

export const metadata: Metadata = { title: "Ugemail" };

export default async function DigestAdminPage() {
  const db = createAdminClient();
  const [content, { count }] = await Promise.all([
    buildDigest(),
    db.from("email_prefs").select("user_id", { count: "exact", head: true }).eq("news", true),
  ]);
  const empty = digestIsEmpty(content);
  const html = renderDigest(content, "Mick", "https://fiskoman.dk/afmeld");

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-deep-900">Ugen på FiskoMan</h1>
        <p className="text-sm text-deep-700">
          Sendes automatisk hver søndag morgen til <b>{count ?? 0}</b> {count === 1 ? "bruger" : "brugere"}, der har sagt ja til
          nyhedsmails. Er der intet nyt i ugen, sendes den ikke.
        </p>
      </div>
      <TestButton />
      {empty ? (
        <p className="rounded-2xl bg-white p-6 text-sm text-deep-700 shadow-sm ring-1 ring-mist-100">
          Der er intet at sende lige nu (ingen fangster med billede, nye artikler eller auktioner der slutter snart).
        </p>
      ) : (
        <iframe title="Forhåndsvisning" srcDoc={html} className="h-[80dvh] w-full rounded-2xl bg-white shadow-sm ring-1 ring-mist-100" />
      )}
    </div>
  );
}
