// src/components/invite-card.tsx
// NY FIL. "Inviter dine fiskevenner"-boks med dit personlige link (fiskoman.dk/i/brugernavn).
// Del-knappen åbner telefonens del-menu (Messenger, SMS osv.); på computer kopieres linket.
// Viser hvor mange du har inviteret, og hvor mange der har givet bonus (første opslag = 10 Flex).

"use client";

import { useState } from "react";
import { Check, Copy, Share2, UserPlus } from "lucide-react";

export default function InviteCard({
  username,
  invited,
  rewarded,
}: {
  username: string;
  invited: number;
  rewarded: number;
}) {
  const link = `https://fiskoman.dk/i/${username}`;
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ældre browsere: vælg teksten i feltet, så den kan kopieres manuelt
      (document.getElementById("invite-link") as HTMLInputElement | null)?.select();
    }
  }

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({
          title: "FiskoMan",
          text: "Kom med på FiskoMan – det sociale netværk for lystfiskere. Del dine fangster og følg med i mine.",
          url: link,
        });
        return;
      } catch {
        return; // Brugeren lukkede del-menuen
      }
    }
    copy();
  }

  return (
    <section className="rounded-2xl bg-deep-900 p-5 text-mist-50 shadow-sm sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-lure-400 text-deep-950">
          <UserPlus className="h-5 w-5" aria-hidden />
        </span>
        <div>
          <h2 className="font-semibold">Inviter dine fiskevenner</h2>
          <p className="mt-0.5 text-sm text-reed-300">
            Du får <b className="text-lure-400">10 Flex</b>, når en ven opretter sig via dit link og laver sit første opslag.
          </p>
        </div>
      </div>

      <div className="mt-4 flex gap-2">
        <input
          id="invite-link"
          readOnly
          value={link}
          onFocus={(e) => e.currentTarget.select()}
          className="min-w-0 flex-1 rounded-lg bg-deep-800 px-3 py-2.5 text-sm text-mist-50 outline-none ring-1 ring-deep-700 focus:ring-lure-400"
          aria-label="Dit invitationslink"
        />
        <button
          type="button"
          onClick={copy}
          className="flex shrink-0 items-center gap-1.5 rounded-lg bg-deep-800 px-3 py-2.5 text-sm font-medium ring-1 ring-deep-700 hover:bg-deep-700"
          aria-label="Kopiér link"
        >
          {copied ? <Check className="h-4 w-4 text-lure-400" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
          <span className="hidden sm:inline">{copied ? "Kopieret" : "Kopiér"}</span>
        </button>
      </div>

      <button
        type="button"
        onClick={share}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-lure-400 py-2.5 text-sm font-bold text-deep-950 hover:bg-lure-500"
      >
        <Share2 className="h-4 w-4" aria-hidden />
        Del dit link
      </button>

      {invited > 0 && (
        <p className="mt-3 text-center text-sm text-reed-300">
          Du har inviteret <b className="text-mist-50">{invited}</b> {invited === 1 ? "fisker" : "fiskere"}
          {rewarded > 0 && (
            <>
              {" "}· <b className="text-lure-400">{rewarded * 10} Flex</b> optjent
            </>
          )}
        </p>
      )}
    </section>
  );
}
