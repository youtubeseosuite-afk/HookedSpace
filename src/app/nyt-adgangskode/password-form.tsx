// src/app/nyt-adgangskode/password-form.tsx
// NY FIL. Vælg en ny adgangskode (to gange). Sender videre til feedet, når den er gemt.

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const inputClass =
  "w-full rounded-lg border border-mist-100 bg-mist-50 px-3 py-2.5 text-deep-950 outline-none focus:border-deep-700 focus:bg-white";

export default function PasswordForm() {
  const router = useRouter();
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (pw.length < 8) return setError("Adgangskoden skal være mindst 8 tegn.");
    if (pw !== pw2) return setError("De to adgangskoder er ikke ens.");
    setBusy(true);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password: pw });
    if (error) {
      setBusy(false);
      const m = error.message.toLowerCase();
      setError(
        m.includes("different from the old")
          ? "Vælg en anden adgangskode end den gamle."
          : m.includes("session")
            ? "Linket er udløbet. Bed om et nyt på siden Glemt adgangskode."
            : "Adgangskoden kunne ikke gemmes. Prøv igen."
      );
      return;
    }
    router.replace("/feed");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label htmlFor="pw" className="mb-1 block text-sm font-medium text-deep-900">
          Ny adgangskode
        </label>
        <input id="pw" type="password" autoComplete="new-password" required value={pw} onChange={(e) => setPw(e.target.value)} className={inputClass} />
        <p className="mt-1 text-xs text-deep-700">Mindst 8 tegn.</p>
      </div>
      <div>
        <label htmlFor="pw2" className="mb-1 block text-sm font-medium text-deep-900">
          Gentag adgangskoden
        </label>
        <input id="pw2" type="password" autoComplete="new-password" required value={pw2} onChange={(e) => setPw2(e.target.value)} className={inputClass} />
      </div>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <button
        disabled={busy}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-deep-900 py-2.5 text-sm font-semibold text-mist-50 hover:bg-deep-800 disabled:opacity-60"
      >
        {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
        Gem ny adgangskode
      </button>
    </form>
  );
}
