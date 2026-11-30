// src/app/(app)/fiskeskole/[kategori]/[slug]/article-actions.tsx
// NY FIL. Knapperne under en artikel: Nyttig (med antal), Gem (til din profil) og Del.
// Del: i dit feed med egen tekst, på Facebook, i Messenger, kopiér link eller telefonens del-menu. Gæster kan dele links.

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ThumbsUp, Bookmark, Share2, Repeat2, Link2, Check, Loader2, MessageCircle, Smartphone, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { openJoinPrompt } from "@/components/join-prompt";

type Visibility = "public" | "followers" | "private";

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="currentColor">
      <path d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.96.93-1.96 1.88v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07Z" />
    </svg>
  );
}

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
  const router = useRouter();
  const [useful, setUseful] = useState(initialUseful);
  const [usefulCount, setUsefulCount] = useState(initialUsefulCount);
  const [saved, setSaved] = useState(initialSaved);
  const [busy, setBusy] = useState<null | "useful" | "save" | "share">(null);
  const [menu, setMenu] = useState(false);
  const [composer, setComposer] = useState(false);
  const [text, setText] = useState("");
  const [visibility, setVisibility] = useState<Visibility>("public");
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  const url = () => `${window.location.origin}${path}`;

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
    else flash(next ? "Gemt. Du finder den på din profil." : "Fjernet fra dine gemte artikler.");
    setBusy(null);
  }

  function flash(t: string, ok = true) {
    setNote({ ok, text: t });
    setTimeout(() => setNote(null), 3000);
  }

  async function shareToFeed() {
    if (!viewerId || busy) return;
    setBusy("share");
    const supabase = createClient();
    const row = { user_id: viewerId, body: text.trim() || null, visibility, shared_article_id: articleId };
    let { error } = await supabase.from("posts").insert(row);
    // Kræver databasen tekst i et opslag, bruges artiklens titel
    if (error?.code === "23514" && !row.body) ({ error } = await supabase.from("posts").insert({ ...row, body: title }));
    setBusy(null);
    if (error) return flash("Artiklen kunne ikke deles. Prøv igen.", false);
    setComposer(false);
    setMenu(false);
    setText("");
    flash("Delt i dit feed.");
    router.refresh();
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url());
      flash("Linket er kopieret.");
    } catch {
      window.prompt("Kopier linket:", url());
    }
    setMenu(false);
  }

  async function nativeShare() {
    try {
      await navigator.share({ url: url(), title });
      setMenu(false);
    } catch (e) {
      if ((e as Error).name !== "AbortError") copyLink();
    }
  }

  function openWindow(href: string) {
    window.open(href, "_blank", "noopener,noreferrer,width=600,height=560");
    setMenu(false);
  }

  const canNative = typeof navigator !== "undefined" && "share" in navigator;
  const isMobile = typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  const btn = "flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ring-1 transition disabled:opacity-60";
  const option = "flex items-center gap-2 rounded-lg bg-white px-3 py-2.5 text-sm font-semibold text-deep-900 ring-1 ring-mist-100 hover:ring-deep-700";

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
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
        <button
          type="button"
          onClick={() => {
            setMenu((v) => !v);
            setComposer(false);
          }}
          aria-expanded={menu}
          className={`${btn} ${menu ? "bg-mist-100 ring-deep-700" : "bg-white ring-mist-100 hover:ring-deep-700"} text-deep-900`}
        >
          <Share2 className="h-4 w-4" aria-hidden /> Del
        </button>
        {note && (
          <span role="status" className={`flex items-center gap-1 text-sm ${note.ok ? "text-reed-500" : "text-red-700"}`}>
            {note.ok && <Check className="h-4 w-4" aria-hidden />} {note.text}
          </span>
        )}
      </div>

      {menu && !composer && (
        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-mist-50 p-3 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => (viewerId ? setComposer(true) : openJoinPrompt("Opret en gratis profil for at dele artikler i dit feed."))}
            className="flex items-center gap-2 rounded-lg bg-deep-900 px-3 py-2.5 text-sm font-semibold text-mist-50 hover:bg-deep-800"
          >
            <Repeat2 className="h-4 w-4" aria-hidden /> Del i dit feed
          </button>
          <button type="button" onClick={() => openWindow(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url())}`)} className={option}>
            <FacebookIcon className="h-4 w-4 text-[#1877F2]" /> Facebook
          </button>
          {isMobile && (
            <a href={`fb-messenger://share/?link=${encodeURIComponent(url())}`} onClick={() => setMenu(false)} className={option}>
              <MessageCircle className="h-4 w-4 text-[#0084FF]" aria-hidden /> Messenger
            </a>
          )}
          <button type="button" onClick={copyLink} className={option}>
            <Link2 className="h-4 w-4" aria-hidden /> Kopiér link
          </button>
          {canNative && (
            <button type="button" onClick={nativeShare} className={option}>
              <Smartphone className="h-4 w-4" aria-hidden /> Mere
            </button>
          )}
        </div>
      )}

      {composer && (
        <div className="space-y-2 rounded-2xl bg-mist-50 p-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-deep-900">Del i dit feed</p>
            <button type="button" onClick={() => setComposer(false)} aria-label="Luk" className="rounded-full p-1 text-deep-700 hover:bg-mist-100">
              <X className="h-4 w-4" />
            </button>
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={5000}
            rows={2}
            autoFocus
            placeholder="Skriv hvorfor artiklen er værd at læse (valgfrit)"
            className="w-full resize-y rounded-lg border border-mist-100 bg-white px-3 py-2 text-sm text-deep-950 outline-none focus:border-deep-700"
          />
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={visibility}
              onChange={(e) => setVisibility(e.target.value as Visibility)}
              aria-label="Hvem kan se delingen"
              className="rounded-lg border border-mist-100 bg-white px-2 py-2 text-sm text-deep-900 outline-none focus:border-deep-700"
            >
              <option value="public">Offentlig (alle, også uden login)</option>
              <option value="followers">Følgere</option>
              <option value="private">Kun mig</option>
            </select>
            <button
              type="button"
              onClick={shareToFeed}
              disabled={busy === "share"}
              className="ml-auto flex items-center gap-2 rounded-lg bg-deep-900 px-4 py-2 text-sm font-semibold text-mist-50 hover:bg-deep-800 disabled:opacity-60"
            >
              {busy === "share" && <Loader2 className="h-4 w-4 animate-spin" />}
              Del nu
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
