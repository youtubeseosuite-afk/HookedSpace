// src/app/(app)/virksomhed/[id]/members.tsx
// NY FIL. Administratorer af virksomhedssiden. Ejeren kan tilføje (med brugernavn) og fjerne administratorer.
// En administrator kan selv forlade siden. Alle administratorer kan redigere siden og lave opslag som virksomheden.

"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Crown, Loader2, UserPlus, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export type Member = {
  user_id: string;
  role: "owner" | "admin";
  username: string;
  display_name: string | null;
  avatar_url: string | null;
};

const ERRORS: Record<string, string> = {
  "Brugeren findes ikke": "Der findes ingen bruger med det brugernavn.",
  "Personen er allerede administrator": "Personen er allerede administrator.",
  "Der kan højst være 10 administratorer": "Der kan højst være 10 administratorer.",
  "Brugeren kan ikke tilføjes": "Brugeren kan ikke tilføjes.",
};

export default function Members({
  businessId,
  meId,
  members,
}: {
  businessId: string;
  meId: string;
  members: Member[];
}) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const iAmOwner = members.some((m) => m.user_id === meId && m.role === "owner");

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const u = username.trim().replace(/^@/, "").toLowerCase();
    if (!u) return;
    setBusy("add");
    setError(null);
    setAdded(null);
    const { error } = await createClient().rpc("add_business_admin", { p_business: businessId, p_username: u });
    setBusy(null);
    if (error) {
      setError(Object.entries(ERRORS).find(([k]) => error.message.includes(k))?.[1] ?? "Kunne ikke tilføje personen. Prøv igen.");
      return;
    }
    setUsername("");
    setAdded(`@${u} er nu administrator og har fået besked.`);
    router.refresh();
  }

  async function remove(m: Member) {
    const leaving = m.user_id === meId;
    if (!confirmRemove(leaving, m)) return;
    setBusy(m.user_id);
    setError(null);
    const { error } = await createClient().rpc("remove_business_admin", { p_business: businessId, p_user: m.user_id });
    setBusy(null);
    if (error) return setError("Kunne ikke fjerne personen. Prøv igen.");
    if (leaving) router.replace("/virksomhed");
    else router.refresh();
  }

  // Simpel bekræftelse uden browserens pop-up: første klik markerer, andet klik fjerner
  const [armed, setArmed] = useState<string | null>(null);
  function confirmRemove(leaving: boolean, m: Member) {
    if (armed === m.user_id) {
      setArmed(null);
      return true;
    }
    setArmed(m.user_id);
    setError(leaving ? "Tryk på Forlad igen for at bekræfte." : `Tryk på Fjern igen for at fjerne @${m.username}.`);
    return false;
  }

  return (
    <section className="space-y-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-mist-100">
      <div>
        <h2 className="font-semibold text-deep-900">Administratorer</h2>
        <p className="text-sm text-deep-700">Administratorer kan redigere siden, se statistik og lave opslag som virksomheden.</p>
      </div>

      <ul className="divide-y divide-mist-100">
        {members.map((m) => {
          const name = m.display_name ?? m.username;
          const canRemove = m.role === "admin" && (iAmOwner || m.user_id === meId);
          return (
            <li key={m.user_id} className="flex items-center gap-3 py-2.5">
              <Link href={`/u/${m.username}`} className="shrink-0">
                {m.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={m.avatar_url} alt="" className="h-10 w-10 rounded-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-reed-500 font-semibold text-white">
                    {name.charAt(0).toUpperCase()}
                  </span>
                )}
              </Link>
              <span className="min-w-0 flex-1">
                <Link href={`/u/${m.username}`} className="block truncate font-semibold text-deep-950 hover:underline">
                  {name}
                  {m.user_id === meId && <span className="font-normal text-deep-700"> (dig)</span>}
                </Link>
                <span className="flex items-center gap-1 text-xs text-deep-700">
                  {m.role === "owner" && <Crown className="h-3 w-3 text-lure-500" aria-hidden />}
                  {m.role === "owner" ? "Ejer" : "Administrator"} · @{m.username}
                </span>
              </span>
              {canRemove && (
                <button
                  type="button"
                  onClick={() => remove(m)}
                  disabled={busy !== null}
                  className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-medium ring-1 disabled:opacity-60 ${
                    armed === m.user_id ? "bg-red-600 text-white ring-red-600" : "text-red-700 ring-red-200 hover:bg-red-50"
                  }`}
                >
                  {busy === m.user_id ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" aria-hidden />}
                  {m.user_id === meId ? "Forlad" : "Fjern"}
                </button>
              )}
            </li>
          );
        })}
      </ul>

      {iAmOwner && (
        <form onSubmit={add} className="flex gap-2 border-t border-mist-100 pt-3">
          <div className="flex min-w-0 flex-1 items-center rounded-lg border border-mist-100 bg-mist-50 px-3 focus-within:border-deep-700 focus-within:bg-white">
            <span className="text-deep-700">@</span>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="brugernavn"
              aria-label="Brugernavn på den nye administrator"
              autoCapitalize="none"
              autoCorrect="off"
              className="w-full bg-transparent py-2 pl-1 text-sm text-deep-950 outline-none"
            />
          </div>
          <button
            disabled={busy !== null || !username.trim()}
            className="flex items-center gap-1.5 rounded-lg bg-deep-900 px-3 py-2 text-sm font-semibold text-white hover:bg-deep-800 disabled:opacity-60"
          >
            {busy === "add" ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" aria-hidden />}
            Tilføj
          </button>
        </form>
      )}

      {error && <p className="text-sm text-red-700">{error}</p>}
      {added && <p className="text-sm font-medium text-reed-500">{added}</p>}
    </section>
  );
}
