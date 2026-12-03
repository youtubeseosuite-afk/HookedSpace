// src/components/follow-suggestions.tsx
// NY FIL. Liste med forslag til fiskere at følge, med Følg-knap ved hver og "Følg alle".
// variant "page": hele listen (efter oprettelse). variant "card": kompakt kort i feedet, der kan lukkes.

"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Loader2, MapPin, UserPlus, Users, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Suggestion } from "@/lib/follow-suggestions";

function Avatar({ s, size }: { s: Suggestion; size: string }) {
  const name = s.display_name ?? s.username;
  return s.avatar_url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={s.avatar_url} alt="" className={`${size} rounded-full object-cover`} referrerPolicy="no-referrer" />
  ) : (
    <span className={`${size} flex items-center justify-center rounded-full bg-reed-500 font-semibold text-white`}>
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

export default function FollowSuggestions({
  meId,
  suggestions,
  variant,
}: {
  meId: string;
  suggestions: Suggestion[];
  variant: "page" | "card";
}) {
  const router = useRouter();
  const [followed, setFollowed] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const [hidden, setHidden] = useState(false);

  async function follow(ids: string[]) {
    const todo = ids.filter((id) => !followed.has(id));
    if (!todo.length) return;
    setBusy(ids.length > 1 ? "all" : ids[0]);
    const { error } = await createClient()
      .from("follows")
      .insert(todo.map((id) => ({ follower_id: meId, following_id: id })));
    setBusy(null);
    if (!error) setFollowed((f) => new Set([...f, ...todo]));
  }

  async function unfollow(id: string) {
    setBusy(id);
    const { error } = await createClient().from("follows").delete().eq("follower_id", meId).eq("following_id", id);
    setBusy(null);
    if (!error)
      setFollowed((f) => {
        const n = new Set(f);
        n.delete(id);
        return n;
      });
  }

  if (!suggestions.length || hidden) return null;
  const allDone = suggestions.every((s) => followed.has(s.id));

  const button = (s: Suggestion, small = false) => {
    const on = followed.has(s.id);
    return (
      <button
        type="button"
        onClick={() => (on ? unfollow(s.id) : follow([s.id]))}
        disabled={busy !== null}
        className={`flex shrink-0 items-center justify-center gap-1.5 rounded-lg font-semibold transition disabled:opacity-60 ${
          small ? "w-full px-3 py-1.5 text-xs" : "px-4 py-2 text-sm"
        } ${on ? "bg-mist-100 text-deep-900" : "bg-deep-900 text-mist-50 hover:bg-deep-800"}`}
      >
        {busy === s.id ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : on ? (
          <Check className="h-4 w-4" aria-hidden />
        ) : (
          <UserPlus className="h-4 w-4" aria-hidden />
        )}
        {on ? "Følger" : "Følg"}
      </button>
    );
  };

  if (variant === "card") {
    return (
      <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-mist-100">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-semibold text-deep-950">
            <Users className="h-5 w-5 text-reed-500" aria-hidden /> Fiskere du måske kender
          </h2>
          <button type="button" onClick={() => setHidden(true)} aria-label="Skjul forslag" className="rounded-full p-1 text-deep-700 hover:bg-mist-100">
            <X className="h-4 w-4" />
          </button>
        </div>
        <ul className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
          {suggestions.map((s) => (
            <li key={s.id} className="w-36 shrink-0 rounded-xl p-3 text-center ring-1 ring-mist-100">
              <Link href={`/u/${s.username}`} className="block">
                <span className="mx-auto block w-fit">
                  <Avatar s={s} size="h-14 w-14 text-lg" />
                </span>
                <span className="mt-2 block truncate text-sm font-semibold text-deep-950">{s.display_name ?? s.username}</span>
                <span className="block truncate text-xs text-deep-700">{s.reason}</span>
              </Link>
              <div className="mt-2">{button(s, true)}</div>
            </li>
          ))}
        </ul>
        {!allDone && (
          <button
            type="button"
            onClick={() => follow(suggestions.map((s) => s.id))}
            disabled={busy !== null}
            className="mt-3 text-sm font-semibold text-deep-900 hover:underline disabled:opacity-60"
          >
            {busy === "all" ? "Følger…" : "Følg alle"}
          </button>
        )}
      </section>
    );
  }

  return (
    <div className="space-y-4">
      <ul className="divide-y divide-mist-100">
        {suggestions.map((s) => (
          <li key={s.id} className="flex items-center gap-3 py-3">
            <Link href={`/u/${s.username}`} target="_blank" className="shrink-0">
              <Avatar s={s} size="h-12 w-12 text-lg" />
            </Link>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold text-deep-950">{s.display_name ?? s.username}</span>
              <span className="flex items-center gap-1 truncate text-xs text-deep-700">
                {s.reason.startsWith("Fra ") && <MapPin className="h-3 w-3 shrink-0" aria-hidden />}
                {s.reason}
              </span>
            </span>
            {button(s)}
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-2 sm:flex-row">
        {!allDone && (
          <button
            type="button"
            onClick={() => follow(suggestions.map((s) => s.id))}
            disabled={busy !== null}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-lure-400 px-4 py-2.5 text-sm font-bold text-deep-950 hover:bg-lure-500 disabled:opacity-60"
          >
            {busy === "all" ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" aria-hidden />}
            Følg alle
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            router.replace("/feed");
            router.refresh();
          }}
          className="flex-1 rounded-lg bg-deep-900 px-4 py-2.5 text-sm font-semibold text-mist-50 hover:bg-deep-800"
        >
          {followed.size ? "Videre til feedet" : "Spring over"}
        </button>
      </div>
    </div>
  );
}
