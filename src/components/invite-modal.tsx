// src/components/invite-modal.tsx
// NY FIL. "Inviter venner" som boks i stedet for en hel side. Åbnes fra menuen.
// Viser dit link med del-knapper, hvor mange du har inviteret, og kort hvordan bonussen virker. Siden /inviter findes stadig.

"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import InviteCard from "@/components/invite-card";

const STEPS = [
  "Del dit link med dine fiskemakkere på Messenger, SMS eller i en Facebook-gruppe.",
  "De kan kigge sig omkring og oprette en profil. Vi husker, at det var dig, i 30 dage.",
  "Når din ven laver sit første opslag, får du 10 Flex.",
];

export default function InviteModal({ username, onClose }: { username: string; onClose: () => void }) {
  const [stats, setStats] = useState<{ invited: number; rewarded: number } | null>(null);

  useEffect(() => {
    let cancelled = false;
    createClient()
      .from("referrals")
      .select("rewarded_at")
      .then(({ data }) => {
        if (!cancelled) setStats({ invited: data?.length ?? 0, rewarded: (data ?? []).filter((r) => r.rewarded_at).length });
      });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      cancelled = true;
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-deep-950/60 sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="invite-modal-title"
    >
      <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-mist-50 p-4 shadow-xl sm:rounded-2xl sm:p-5">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h2 id="invite-modal-title" className="text-xl font-bold text-deep-950">
              Inviter venner
            </h2>
            <p className="text-sm text-deep-700">FiskoMan bliver bedre, jo flere af dine fiskevenner der er med.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Luk" className="rounded-full p-1.5 text-deep-700 hover:bg-mist-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <InviteCard username={username} invited={stats?.invited ?? 0} rewarded={stats?.rewarded ?? 0} />

        <ol className="mt-4 space-y-2.5 px-1">
          {STEPS.map((s, i) => (
            <li key={s} className="flex gap-3 text-sm text-deep-800">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-deep-900 text-xs font-bold text-white">
                {i + 1}
              </span>
              {s}
            </li>
          ))}
        </ol>
        <p className="mt-3 px-1 text-xs text-deep-700">Du kan højst få bonus for 10 invitationer pr. 30 dage.</p>
      </div>
    </div>
  );
}
