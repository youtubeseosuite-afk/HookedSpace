// src/app/(app)/fiskeskole/[kategori]/[slug]/read-tracker.tsx
// NY FIL. Markerer artiklen som læst, når man er nået til bunden og har været på siden et stykke tid.
// Viser hvor mange artikler man har læst, og hvor langt der er til næste badge (Skolebænken 5, Flittig elev 10, Fiskeprofessor 25).

"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import BadgeIcon from "@/components/badge-icon";

const BADGES = [
  { id: "skole_5", name: "Skolebænken", need: 5 },
  { id: "skole_10", name: "Flittig elev", need: 10 },
  { id: "skole_25", name: "Fiskeprofessor", need: 25 },
];

export default function ReadTracker({
  articleId,
  viewerId,
  username,
  initialRead,
  initialCount,
  minSeconds,
}: {
  articleId: string;
  viewerId: string | null;
  username: string | null;
  initialRead: boolean;
  initialCount: number;
  minSeconds: number;
}) {
  const [read, setRead] = useState(initialRead);
  const [count, setCount] = useState(initialCount);
  const [earned, setEarned] = useState<(typeof BADGES)[number] | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const started = useRef(0);

  useEffect(() => {
    started.current = Date.now();
  }, []);

  useEffect(() => {
    if (!viewerId || read || !ref.current) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let done = false;

    const mark = async () => {
      if (done) return;
      done = true;
      const { error } = await createClient().from("article_reads").insert({ article_id: articleId, user_id: viewerId });
      if (error && error.code !== "23505") {
        done = false;
        return;
      }
      setRead(true);
      if (!error) {
        const next = count + 1;
        setCount(next);
        setEarned(BADGES.find((b) => b.need === next) ?? null);
      }
    };

    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || done) return;
      const left = minSeconds * 1000 - (Date.now() - started.current);
      if (left <= 0) mark();
      else if (!timer) timer = setTimeout(mark, left);
    });
    io.observe(ref.current);
    return () => {
      io.disconnect();
      if (timer) clearTimeout(timer);
    };
  }, [viewerId, read, articleId, count, minSeconds]);

  if (!viewerId) {
    return (
      <div ref={ref} className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-mist-100">
        <BadgeIcon id="skole_5" size={44} />
        <p className="text-sm text-deep-800">
          <Link href="/login?opret=1" className="font-semibold text-deep-950 underline">
            Opret en gratis profil
          </Link>{" "}
          og få badges for de artikler, du læser i Fiskeskolen.
        </p>
      </div>
    );
  }

  const next = BADGES.find((b) => count < b.need) ?? null;
  const prevNeed = next ? (BADGES[BADGES.indexOf(next) - 1]?.need ?? 0) : 25;
  const pct = next ? Math.round(((count - prevNeed) / (next.need - prevNeed)) * 100) : 100;

  return (
    <div ref={ref} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-mist-100">
      {earned ? (
        <Link href={username ? `/u/${username}` : "#"} className="flex items-center gap-3">
          <BadgeIcon id={earned.id} size={56} />
          <p className="text-sm text-deep-900">
            <span className="block text-base font-bold text-deep-950">Nyt badge: {earned.name}!</span>
            Du har læst {count} artikler i Fiskeskolen. Se det på din profil.
          </p>
        </Link>
      ) : (
        <div className="flex items-center gap-3">
          {next ? <BadgeIcon id={next.id} size={44} locked /> : <BadgeIcon id="skole_25" size={44} />}
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-deep-950">
              {read ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-reed-500" aria-hidden /> Læst
                </>
              ) : (
                "Læs artiklen til ende, så tæller den med"
              )}
            </p>
            <p className="text-xs text-deep-700">
              {next
                ? `${count} ${count === 1 ? "artikel" : "artikler"} læst · ${next.need - count} mere til ${next.name}`
                : `${count} artikler læst. Du har alle Fiskeskolens badges.`}
            </p>
            {next && (
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-mist-100">
                <div className="h-full rounded-full bg-lure-400 transition-all" style={{ width: `${Math.max(4, pct)}%` }} />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
