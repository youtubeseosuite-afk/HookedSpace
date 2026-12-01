// src/app/(app)/fiskeskole/[kategori]/[slug]/article-actions.tsx
// OPDATERET (Del bruger den fælles del-menu med Facebook-gruppe). Knapperne under en artikel: Nyttig (med antal),
// Gem (til din profil) og Del (i feedet, Facebook, Facebook-gruppe, Messenger, kopiér link og telefonens del-menu).

"use client";

import { useState } from "react";
import { ThumbsUp, Bookmark, Check } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { openJoinPrompt } from "@/components/join-prompt";
import ShareMenu from "@/components/share-menu";

export default function ArticleActions({
  articleId,
  path,
  title,
  viewerId,
  initialUseful,
  initialUsefulCount,
  initialSaved,
}: {
  articleId: string;
  path: string;
  title: string;
  viewerId: string | null;
  initialUseful: boolean;
  initialUsefulCount: number;
  initialSaved: boolean;
}) {
  const [useful, setUseful] = useState(initialUseful);
  const [usefulCount, setUsefulCount] = useState(initialUsefulCount);
  const [saved, setSaved] = useState(initialSaved);
  const [busy, setBusy] = useState<null | "useful" | "save">(null);
  const [note, setNote] = useState<string | null>(null);

  async function toggleUseful() {
    if (!viewerId) return openJoinPrompt("Opret en gratis profil for at markere artikler som nyttige.");
    if (busy) return;
    setBusy("useful");
    const supabase = createClient();
    const next = !useful;
    setUseful(next);
    setUsefulCount((c) => Math.max(0, c + (next ? 1 : -1)));
    const { error } = next
      ? await supabase.from("article_useful").insert({ article_id: articleId, user_id: viewerId })
      : await supabase.from("article_useful").delete().eq("article_id", articleId).eq("user_id", viewerId);
    if (error && error.code !== "23505") {
      setUseful(!next);
      setUsefulCount((c) => Math.max(0, c + (next ? -1 : 1)));
    }
    setBusy(null);
  }

  async function toggleSave() {
    if (!viewerId) return openJoinPrompt("Opret en gratis profil for at gemme artikler til senere.");
    if (busy) return;
    setBusy("save");
    const supabase = createClient();
    const next = !saved;
    setSaved(next);
    const { error } = next
      ? await supabase.from("article_saves").insert({ article_id: articleId, user_id: viewerId })
      : await supabase.from("article_saves").delete().eq("article_id", articleId).eq("user_id", viewerId);
    if (error && error.code !== "23505") setSaved(!next);
    else {
      setNote(next ? "Gemt. Du finder den på din profil." : "Fjernet fra dine gemte artikler.");
      setTimeout(() => setNote(null), 3000);
    }
    setBusy(null);
  }

  const btn = "flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ring-1 transition disabled:opacity-60";

  return (
    <ShareMenu
      path={path}
      title={title}
      viewerId={viewerId}
      feed={{ column: "shared_article_id", id: articleId }}
      placeholder="Skriv hvorfor artiklen er værd at læse (valgfrit)"
      leading={
        <>
          <button
            type="button"
            onClick={toggleUseful}
            aria-pressed={useful}
            className={`${btn} ${useful ? "bg-reed-500 text-white ring-reed-500" : "bg-white text-deep-900 ring-mist-100 hover:ring-deep-700"}`}
          >
            <ThumbsUp className={`h-4 w-4 ${useful ? "fill-white/30" : ""}`} aria-hidden />
            Nyttig{usefulCount > 0 && <span className="tabular-nums">· {usefulCount}</span>}
          </button>
          <button
            type="button"
            onClick={toggleSave}
            aria-pressed={saved}
            className={`${btn} ${saved ? "bg-deep-900 text-mist-50 ring-deep-900" : "bg-white text-deep-900 ring-mist-100 hover:ring-deep-700"}`}
          >
            <Bookmark className={`h-4 w-4 ${saved ? "fill-lure-400 text-lure-400" : ""}`} aria-hidden />
            {saved ? "Gemt" : "Gem"}
          </button>
          {note && (
            <span role="status" className="order-last flex items-center gap-1 text-sm text-reed-500">
              <Check className="h-4 w-4" aria-hidden /> {note}
            </span>
          )}
        </>
      }
    />
  );
}
