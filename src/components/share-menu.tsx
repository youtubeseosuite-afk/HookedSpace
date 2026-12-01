// src/components/share-menu.tsx
// OPDATERET (del i en Facebook-gruppe: kopierer en færdig tekst med link og åbner dine grupper).
// "Del"-knap med valgene: del i dit feed (med egen tekst og synlighed), Facebook, Facebook-gruppe, Messenger (mobil), kopiér link
// og telefonens del-menu. Bruges på auktioner. Gæster kan dele links, men skal have en profil for at dele i feedet.

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Share2, Repeat2, Link2, Check, Loader2, MessageCircle, Smartphone, X, Users, ExternalLink } from "lucide-react";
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

export default function ShareMenu({
  path,
  title,
  viewerId,
  feed,
  placeholder = "Skriv noget (valgfrit)",
  groupText,
}: {
  path: string;
  title: string;
  viewerId: string | null;
  // Hvad der deles i feedet. null = kun links (fx en afsluttet auktion).
  feed: { column: "shared_auction_id" | "shared_article_id"; id: string } | null;
  placeholder?: string;
  // Færdig tekst til et opslag i en Facebook-gruppe (linket sættes på til sidst)
  groupText?: string;
}) {
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [composer, setComposer] = useState(false);
  const [text, setText] = useState("");
  const [visibility, setVisibility] = useState<Visibility>("public");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [group, setGroup] = useState<{ text: string; copied: boolean } | null>(null);

  const url = () => `${window.location.origin}${path}`;

  function flash(t: string, ok = true) {
    setNote({ ok, text: t });
    setTimeout(() => setNote(null), 3000);
  }

  async function shareToFeed() {
    if (!viewerId || !feed || busy) return;
    setBusy(true);
    const supabase = createClient();
    const row = { user_id: viewerId, body: text.trim() || null, visibility, [feed.column]: feed.id };
    let { error } = await supabase.from("posts").insert(row);
    // Kræver databasen tekst i et opslag, bruges titlen
    if (error?.code === "23514" && !row.body) ({ error } = await supabase.from("posts").insert({ ...row, body: title }));
    setBusy(false);
    if (error) return flash("Det kunne ikke deles. Prøv igen.", false);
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

  // Facebook lader ikke andre sider dele direkte i grupper. Vi kopierer en færdig tekst, og man indsætter den i gruppen.
  async function shareToGroup() {
    const full = `${groupText ?? title}\n\n${url()}`;
    let copied = false;
    try {
      await navigator.clipboard.writeText(full);
      copied = true;
    } catch {
      /* vises i feltet, så den kan kopieres manuelt */
    }
    setMenu(false);
    setGroup({ text: full, copied });
  }

  function openWindow(href: string) {
    window.open(href, "_blank", "noopener,noreferrer,width=600,height=560");
    setMenu(false);
  }

  const canNative = typeof navigator !== "undefined" && "share" in navigator;
  const isMobile = typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const option = "flex items-center gap-2 rounded-lg bg-white px-3 py-2.5 text-sm font-semibold text-deep-900 ring-1 ring-mist-100 hover:ring-deep-700";

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setMenu((v) => !v);
            setComposer(false);
            setGroup(null);
          }}
          aria-expanded={menu}
          className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-deep-900 ring-1 transition ${
            menu ? "bg-mist-100 ring-deep-700" : "bg-white ring-mist-100 hover:ring-deep-700"
          }`}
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
        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-mist-50 p-3">
          {feed && (
            <button
              type="button"
              onClick={() => (viewerId ? setComposer(true) : openJoinPrompt("Opret en gratis profil for at dele i dit feed."))}
              className="flex items-center gap-2 rounded-lg bg-deep-900 px-3 py-2.5 text-sm font-semibold text-mist-50 hover:bg-deep-800"
            >
              <Repeat2 className="h-4 w-4" aria-hidden /> Del i dit feed
            </button>
          )}
          <button type="button" onClick={() => openWindow(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url())}`)} className={option}>
            <FacebookIcon className="h-4 w-4 text-[#1877F2]" /> Facebook
          </button>
          <button type="button" onClick={shareToGroup} className={option}>
            <Users className="h-4 w-4 text-[#1877F2]" aria-hidden /> Facebook-gruppe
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

      {group && (
        <div className="space-y-2 rounded-2xl bg-mist-50 p-3">
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-deep-900">
              {group.copied && <Check className="h-4 w-4 text-reed-500" aria-hidden />}
              {group.copied ? "Teksten er kopieret" : "Kopiér teksten herunder"}
            </p>
            <button type="button" onClick={() => setGroup(null)} aria-label="Luk" className="rounded-full p-1 text-deep-700 hover:bg-mist-100">
              <X className="h-4 w-4" />
            </button>
          </div>
          <textarea
            readOnly
            value={group.text}
            rows={5}
            onFocus={(e) => e.currentTarget.select()}
            className="w-full resize-none rounded-lg border border-mist-100 bg-white px-3 py-2 text-sm text-deep-950 outline-none"
          />
          <ol className="list-decimal space-y-0.5 pl-5 text-sm text-deep-800">
            <li>Åbn Facebook og vælg gruppen.</li>
            <li>Tryk på &quot;Skriv noget&quot;.</li>
            <li>Hold fingeren nede i feltet og vælg Indsæt (på computer: Ctrl+V).</li>
          </ol>
          <a
            href="https://www.facebook.com/groups/feed/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-lg bg-[#1877F2] px-4 py-2.5 text-sm font-bold text-white hover:opacity-90"
          >
            Åbn mine Facebook-grupper <ExternalLink className="h-4 w-4" aria-hidden />
          </a>
          <p className="text-xs text-deep-700">Billedet og prisen vises automatisk, når linket er sat ind. Tjek gruppens regler for salgsopslag.</p>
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
            placeholder={placeholder}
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
              disabled={busy}
              className="ml-auto flex items-center gap-2 rounded-lg bg-deep-900 px-4 py-2 text-sm font-semibold text-mist-50 hover:bg-deep-800 disabled:opacity-60"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              Del nu
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
