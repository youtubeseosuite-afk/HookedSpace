// src/app/(app)/indstillinger/email-toggle.tsx
// NY FIL. Slå mails om auktioner til/fra (overbudt, vundet, tabt). Gemmes på profilen (profiles.email_auctions).

"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function EmailToggle({ userId, initial }: { userId: string; initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function toggle() {
    const next = !on;
    setBusy(true);
    setError(false);
    const supabase = createClient();
    const { error } = await supabase.from("profiles").update({ email_auctions: next }).eq("id", userId);
    setBusy(false);
    if (error) return setError(true);
    setOn(next);
  }

  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="font-medium text-deep-950">Auktioner</p>
        <p className="text-sm text-deep-700">Mail når du er overbudt, har vundet eller har tabt en auktion.</p>
        {error && <p className="mt-1 text-sm text-red-700">Kunne ikke gemme. Prøv igen.</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label="Mails om auktioner"
        onClick={toggle}
        disabled={busy}
        className={`relative h-7 w-12 shrink-0 rounded-full transition ${on ? "bg-reed-500" : "bg-mist-100"} disabled:opacity-60`}
      >
        <span className={`absolute top-1 flex h-5 w-5 items-center justify-center rounded-full bg-white shadow transition-all ${on ? "left-6" : "left-1"}`}>
          {busy && <Loader2 className="h-3 w-3 animate-spin text-deep-700" />}
        </span>
      </button>
    </div>
  );
}
