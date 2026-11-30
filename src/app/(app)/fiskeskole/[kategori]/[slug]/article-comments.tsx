// src/app/(app)/fiskeskole/[kategori]/[slug]/article-comments.tsx
// NY FIL. Kommentarer under en artikel: læs (også som gæst), skriv, slet egne (admins kan slette alle) og rapportér andres.

"use client";

import { useState } from "react";
import Link from "next/link";
import { MessageCircle, Send, Trash2, Flag, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import ReportDialog from "@/components/report-dialog";
import { openJoinPrompt } from "@/components/join-prompt";
import { ARTICLE_COMMENT_SELECT, type ArticleComment } from "@/lib/article-options";


function shortTime(iso: string) {
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "nu";
  if (s < 3600) return `${Math.floor(s / 60)} min`;
  if (s < 86400) return `${Math.floor(s / 3600)} t`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} d`;
  return new Date(iso).toLocaleDateString("da-DK", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Copenhagen" });
}

function Avatar({ name, url }: { name: string; url: string | null }) {
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" referrerPolicy="no-referrer" />;
  }
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-reed-500 text-sm font-semibold text-white">
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

export default function ArticleComments({
  articleId,
  viewerId,
  isAdmin,
  initial,
}: {
  articleId: string;
  viewerId: string | null;
  isAdmin: boolean;
  initial: ArticleComment[];
}) {
  const [comments, setComments] = useState(initial);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reportId, setReportId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!viewerId) return openJoinPrompt("Opret en gratis profil for at kommentere.");
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setError(null);
    const { data, error } = await createClient()
      .from("article_comments")
      .insert({ article_id: articleId, user_id: viewerId, body })
      .select(ARTICLE_COMMENT_SELECT)
      .single();
    setSending(false);
    if (error || !data) return setError("Kommentaren kunne ikke sendes. Prøv igen.");
    setComments((c) => [...c, data as unknown as ArticleComment]);
    setText("");
  }

  async function remove(id: string) {
    if (!window.confirm("Slet kommentaren?")) return;
    setDeleting(id);
    const { error } = await createClient().from("article_comments").delete().eq("id", id);
    setDeleting(null);
    if (!error) setComments((c) => c.filter((x) => x.id !== id));
  }

  return (
    <section id="kommentarer" aria-labelledby="kommentarer-titel" className="scroll-mt-24">
      <h2 id="kommentarer-titel" className="mb-3 flex items-center gap-2 text-xl font-bold text-deep-950">
        <MessageCircle className="h-5 w-5" aria-hidden /> Kommentarer{comments.length > 0 && ` (${comments.length})`}
      </h2>

      <div className="rounded-2xl bg-white shadow-sm ring-1 ring-mist-100">
        {comments.length === 0 ? (
          <p className="p-4 text-sm text-deep-700">Ingen kommentarer endnu. Har du et spørgsmål eller et godt tip, så skriv det her.</p>
        ) : (
          <ul className="divide-y divide-mist-100">
            {comments.map((c) => {
              const name = c.author?.display_name ?? c.author?.username ?? "Lystfisker";
              const mine = c.user_id === viewerId;
              return (
                <li key={c.id} className="flex gap-3 p-4">
                  {c.author?.username ? (
                    <Link href={`/u/${c.author.username}`}>
                      <Avatar name={name} url={c.author.avatar_url} />
                    </Link>
                  ) : (
                    <Avatar name={name} url={null} />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">
                      {c.author?.username ? (
                        <Link href={`/u/${c.author.username}`} className="font-semibold text-deep-950 hover:underline">
                          {name}
                        </Link>
                      ) : (
                        <span className="font-semibold text-deep-950">{name}</span>
                      )}{" "}
                      <span className="text-xs text-deep-700">· {shortTime(c.created_at)}</span>
                    </p>
                    <p className="mt-0.5 whitespace-pre-wrap break-words text-[15px] leading-relaxed text-deep-900">{c.body}</p>
                    <div className="mt-1 flex gap-3">
                      {(mine || isAdmin) && (
                        <button
                          type="button"
                          onClick={() => remove(c.id)}
                          disabled={deleting === c.id}
                          className="flex items-center gap-1 text-xs font-medium text-deep-700 hover:text-red-700"
                        >
                          {deleting === c.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" aria-hidden />}
                          Slet
                        </button>
                      )}
                      {viewerId && !mine && (
                        <button
                          type="button"
                          onClick={() => setReportId(c.id)}
                          className="flex items-center gap-1 text-xs font-medium text-deep-700 hover:text-red-700"
                        >
                          <Flag className="h-3.5 w-3.5" aria-hidden /> Rapportér
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <form onSubmit={send} className="flex items-end gap-2 border-t border-mist-100 p-3">
          <label htmlFor="ny-kommentar" className="sr-only">
            Skriv en kommentar
          </label>
          <textarea
            id="ny-kommentar"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onFocus={() => !viewerId && openJoinPrompt("Opret en gratis profil for at kommentere.")}
            maxLength={1000}
            rows={1}
            placeholder={viewerId ? "Skriv en kommentar" : "Log ind for at kommentere"}
            className="max-h-40 min-h-[42px] flex-1 resize-y rounded-xl border border-mist-100 bg-mist-50 px-3 py-2 text-sm text-deep-950 outline-none focus:border-deep-700 focus:bg-white"
          />
          <button
            type="submit"
            disabled={sending || (!!viewerId && !text.trim())}
            aria-label="Send kommentar"
            className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl bg-deep-900 text-mist-50 hover:bg-deep-800 disabled:opacity-50"
          >
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </button>
        </form>
        {error && <p className="px-4 pb-3 text-xs text-red-700">{error}</p>}
      </div>

      {reportId && <ReportDialog targetType="article_comment" targetId={reportId} onClose={() => setReportId(null)} />}
    </section>
  );
}
