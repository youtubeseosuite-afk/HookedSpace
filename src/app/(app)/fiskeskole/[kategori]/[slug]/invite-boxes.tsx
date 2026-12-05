// src/app/(app)/fiskeskole/[kategori]/[slug]/invite-boxes.tsx
// NY. Små "inviter venner"-bokse til medlemmer, der læser en artikel.
// Midt i artiklen: send artiklen til en fiskeven via dit invitationslink (fiskoman.dk/i/brugernavn?til=artiklen),
// så vennen lander i artiklen, og du får bonus, hvis vennen opretter sig. Efter artiklen: inviter venner til FiskoMan.
// Del-knappen åbner telefonens del-menu (Messenger, SMS osv.); på computer kopieres linket.

"use client";

import { useState } from "react";
import { Check, Copy, Send, UserPlus } from "lucide-react";

const ASK: Record<string, string> = {
  havoerredfiskeri: "Kender du en, der fisker efter havørred?",
  geddefiskeri: "Kender du en, der fisker efter gedde?",
  "put-and-take": "Kender du en, der skal i put and take?",
  havfiskeri: "Kender du en, der fisker i saltvand?",
  fluefiskeri: "Kender du en, der fisker med flue?",
  fiskegrej: "Kender du en, der skal købe grej?",
  fiskerejser: "Kender du en, der skal på fisketur i udlandet?",
};

const BONUS = "Du får 10 Flex, når vennen opretter sig via dit link og laver sit første opslag.";

function useShare(url: string, title: string, text: string) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Kopiér linket:", url);
    }
  }
  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
      } catch {
        // Brugeren lukkede del-menuen
      }
      return;
    }
    copy();
  }
  return { copied, copy, share };
}

export function InviteArticleBox({
  username,
  path,
  title,
  category,
}: {
  username: string;
  path: string;
  title: string;
  category: string;
}) {
  const url = `https://fiskoman.dk/i/${username}?til=${encodeURIComponent(path)}`;
  const { copied, copy, share } = useShare(url, title, `Den her kunne være noget for dig: ${title}`);
  return (
    <aside aria-label="Send artiklen til en fiskeven" className="my-8 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-mist-100 sm:p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-lure-400 text-deep-950">
          <Send className="h-4 w-4" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-[17px] font-bold leading-snug text-deep-950">{ASK[category] ?? "Kender du en, der også fisker?"}</p>
          <p className="mt-0.5 text-[15px] leading-snug text-deep-700">Send artiklen med dit invitationslink. {BONUS}</p>
        </div>
      </div>
      <div className="mt-3 flex gap-2 sm:pl-12">
        <button
          type="button"
          onClick={share}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-deep-900 px-4 py-2 text-sm font-bold text-mist-50 hover:bg-deep-800 sm:flex-none"
        >
          <Send className="h-4 w-4" aria-hidden /> Send artiklen
        </button>
        <button
          type="button"
          onClick={copy}
          className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-deep-800 ring-1 ring-mist-100 hover:bg-mist-50"
        >
          {copied ? <Check className="h-4 w-4 text-reed-500" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
          {copied ? "Kopieret" : "Kopiér link"}
        </button>
      </div>
    </aside>
  );
}

export function InviteFriendsBox({ username }: { username: string }) {
  const url = `https://fiskoman.dk/i/${username}`;
  const { copied, copy, share } = useShare(
    url,
    "FiskoMan",
    "Kom med på FiskoMan – det sociale netværk for lystfiskere. Del dine fangster og følg med i mine.",
  );
  return (
    <aside aria-label="Inviter dine fiskevenner" className="mt-6 flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-mist-100 sm:flex-row sm:items-center">
      <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full bg-deep-900 text-lure-400 sm:flex">
        <UserPlus className="h-4 w-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-bold text-deep-950">Fisker dine venner også?</p>
        <p className="text-sm text-deep-700">Inviter dem til FiskoMan. {BONUS}</p>
      </div>
      <div className="flex shrink-0 gap-2">
        <button
          type="button"
          onClick={share}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-lure-400 px-4 py-2 text-sm font-bold text-deep-950 hover:bg-lure-500"
        >
          <UserPlus className="h-4 w-4" aria-hidden /> Inviter
        </button>
        <button
          type="button"
          onClick={copy}
          aria-label="Kopiér invitationslink"
          className="flex items-center rounded-lg px-3 py-2 text-deep-800 ring-1 ring-mist-100 hover:bg-mist-50"
        >
          {copied ? <Check className="h-4 w-4 text-reed-500" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
        </button>
      </div>
    </aside>
  );
}
