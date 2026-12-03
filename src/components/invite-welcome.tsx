// src/components/invite-welcome.tsx
// NY FIL. Pop-up der åbner med det samme, når en gæst kommer ind på feedet via et invitationslink (/feed?inviteret=brugernavn).
// Viser hvem der inviterede, og giver valget: opret profil (Google eller email) eller kig dig omkring som gæst.
// Når boksen lukkes, fjernes ?inviteret fra adressen, så den ikke kommer igen ved genindlæsning.

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { LogoBadge } from "@/components/logo";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
      <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.3 12 2.3 6.6 2.3 2.3 6.6 2.3 12s4.3 9.7 9.7 9.7c5.6 0 9.3-3.9 9.3-9.5 0-.6-.1-1.1-.2-1.6H12z" />
    </svg>
  );
}

export default function InviteWelcome({ name, avatarUrl }: { name: string | null; avatarUrl: string | null }) {
  const router = useRouter();
  const [open, setOpen] = useState(true);
  const [busy, setBusy] = useState(false);

  const close = () => {
    setOpen(false);
    router.replace("/feed", { scroll: false });
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  async function google() {
    setBusy(true);
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback?next=/feed` },
    });
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-deep-950/70 sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && close()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="invite-title"
    >
      <div className="w-full max-w-sm rounded-t-2xl bg-white p-6 text-center shadow-xl sm:rounded-2xl">
        {name ? (
          <div className="mx-auto mb-3 w-fit">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatarUrl} alt="" className="h-16 w-16 rounded-full object-cover ring-4 ring-lure-400" referrerPolicy="no-referrer" />
            ) : (
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-reed-500 text-2xl font-bold text-white ring-4 ring-lure-400">
                {name.charAt(0).toUpperCase()}
              </span>
            )}
          </div>
        ) : (
          <LogoBadge size="xl" className="mx-auto mb-3 ring-1 ring-mist-100" />
        )}
        <h2 id="invite-title" className="text-xl font-bold text-deep-950">
          {name ? `${name} har inviteret dig til FiskoMan` : "Velkommen til FiskoMan"}
        </h2>
        <p className="mt-1 text-sm text-deep-700">
          Det sociale netværk for lystfiskere. Del dine fangster, følg andre fiskere og find nye steder at fiske. Det er gratis.
        </p>

        <div className="mt-5 space-y-2">
          <button
            type="button"
            onClick={google}
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-deep-950 ring-1 ring-mist-100 hover:bg-mist-50 disabled:opacity-60"
          >
            <GoogleIcon /> Fortsæt med Google
          </button>
          <Link
            href="/login?opret=1&next=/feed"
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-lure-400 px-4 py-2.5 text-sm font-bold text-deep-950 hover:bg-lure-500"
          >
            <Mail className="h-4 w-4" aria-hidden /> Opret gratis profil med email
          </Link>
          <button
            type="button"
            onClick={close}
            className="flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-deep-900 hover:bg-mist-50"
          >
            <Eye className="h-4 w-4" aria-hidden /> Kig dig omkring som gæst
          </button>
        </div>

        <p className="mt-3 text-sm text-deep-700">
          Har du allerede en profil?{" "}
          <Link href="/login?next=/feed" className="font-semibold text-deep-900 underline">
            Log ind
          </Link>
        </p>
      </div>
    </div>
  );
}
