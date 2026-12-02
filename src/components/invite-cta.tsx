// src/components/invite-cta.tsx
// NY FIL. Små "Inviter venner"-opfordringer, der bruger dit personlige link (fiskoman.dk/i/brugernavn).
//   * useInviteShare(): åbner telefonens del-menu (Messenger, SMS osv.) eller kopierer linket på computer.
//   * InviteFeedCard: kort i feedet. Kan lukkes og vises så først igen efter 14 dage (huskes i browseren).

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Share2, UserPlus, X } from "lucide-react";

export const INVITE_TEXT = "Kom med på FiskoMan – det sociale netværk for lystfiskere. Del dine fangster og følg med i mine.";

export function inviteLink(username: string) {
  return `https://fiskoman.dk/i/${username}`;
}

export function useInviteShare(username: string) {
  const [copied, setCopied] = useState(false);
  const link = inviteLink(username);

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title: "FiskoMan", text: INVITE_TEXT, url: link });
      } catch {
        // Brugeren lukkede del-menuen
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Kopiér dit invitationslink:", link);
    }
  }

  return { link, share, copied };
}

const DISMISS_KEY = "fm_invite_card_hidden_until";
const HIDE_DAYS = 14;

export function InviteFeedCard({ username }: { username: string }) {
  const [visible, setVisible] = useState(false);
  const { share, copied } = useInviteShare(username);

  // Vis kun, hvis kortet ikke er lukket inden for de sidste 14 dage
  useEffect(() => {
    try {
      const until = Number(localStorage.getItem(DISMISS_KEY) ?? 0);
      setVisible(Date.now() > until);
    } catch {
      setVisible(true);
    }
  }, []);

  function close() {
    setVisible(false);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now() + HIDE_DAYS * 24 * 60 * 60 * 1000));
    } catch {
      // Ingen lagring – kortet kommer bare igen næste gang
    }
  }

  if (!visible) return null;

  return (
    <section className="relative rounded-2xl bg-deep-900 p-5 text-mist-50 shadow-sm">
      <button
        type="button"
        onClick={close}
        aria-label="Luk"
        className="absolute right-3 top-3 rounded-lg p-1 text-reed-300 hover:bg-deep-800 hover:text-mist-50"
      >
        <X className="h-5 w-5" />
      </button>
      <div className="flex items-start gap-3 pr-8">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-lure-400 text-deep-950">
          <UserPlus className="h-5 w-5" aria-hidden />
        </span>
        <div>
          <h2 className="font-semibold">Hvem fisker du med?</h2>
          <p className="mt-0.5 text-sm text-reed-300">
            Inviter dine fiskemakkere. Du får <b className="text-lure-400">10 Flex</b> for hver, der opretter sig og laver sit
            første opslag.
          </p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={share}
          className="flex items-center gap-2 rounded-lg bg-lure-400 px-4 py-2.5 text-sm font-bold text-deep-950 hover:bg-lure-500"
        >
          {copied ? <Check className="h-4 w-4" aria-hidden /> : <Share2 className="h-4 w-4" aria-hidden />}
          {copied ? "Link kopieret" : "Inviter venner"}
        </button>
        <Link href="/inviter" className="rounded-lg px-4 py-2.5 text-sm font-semibold ring-1 ring-reed-300/40 hover:bg-deep-800">
          Se mine invitationer
        </Link>
      </div>
    </section>
  );
}
