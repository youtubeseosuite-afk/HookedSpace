// src/app/(app)/indstillinger/news-toggle.tsx
// NY FIL. Sig ja eller nej til nyhedsmails (markedsføring). Ja gemmer tidspunkt og den tekst, man sagde ja til (set_news_consent).

"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { NEWS_CONSENT_TEXT } from "@/lib/email-consent";

export default function NewsToggle({ initial }: { initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function toggle() {
    const next = !on;
    setBusy(true);
    setError(false);
    const { error } = await createClient().rpc("set_news_consent", {
      p_on: next,
      p_source: "indstillinger",
      p_text: NEWS_CONSENT_TEXT,
    });
    setBusy(false);
    if (error) return setError(true);
    setOn(next);
  }

  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="font-medium text-deep-950">Nyhedsmails</p>
        <p className="text-sm text-deep-700">{NEWS_CONSENT_TEXT}</p>
        {error && <p className="mt-1 text-sm text-red-700">Kunne ikke gemme. Prøv igen.</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label="Nyhedsmails"
        onClick={toggle}
        disabled={busy}
        className={`relative mt-1 h-7 w-12 shrink-0 rounded-full transition ${on ? "bg-reed-500" : "bg-mist-100"} disabled:opacity-60`}
      >
        <span className={`absolute top-1 flex h-5 w-5 items-center justify-center rounded-full bg-white shadow transition-all ${on ? "left-6" : "left-1"}`}>
          {busy && <Loader2 className="h-3 w-3 animate-spin text-deep-700" />}
        </span>
      </button>
    </div>
  );
}
