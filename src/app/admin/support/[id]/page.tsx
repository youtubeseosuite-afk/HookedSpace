// src/app/admin/support/[id]/page.tsx
// NY FIL. Admin: én ticket. Viser hvem der skrev, hele samtalen (Beskeder eller mails) og en svarboks.
// Status kan skiftes til Ny, Besvaret eller Lukket.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Mail, MessageCircle } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSupportAccountId } from "@/lib/support";
import { SUPPORT_TOPICS } from "@/app/(app)/support/topics";
import { dkDateTime } from "../../format";
import { TICKET_STATUS, ticketStatus } from "../labels";
import { setTicketStatus } from "../actions";
import ReplyForm from "./reply-form";

export const metadata: Metadata = { title: "Ticket" };

type Bubble = { id: string; fromSupport: boolean; body: string; at: string; note?: string };

export default async function TicketPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const db = createAdminClient();
  const { data: t } = await db
    .from("support_messages")
    .select("id, user_id, name, email, topic, message, page, user_agent, status, conversation_id, created_at, user:profiles!support_messages_user_id_fkey ( username )")
    .eq("id", id)
    .maybeSingle();
  if (!t) notFound();
  const username = (t.user as unknown as { username: string | null } | null)?.username ?? null;

  let bubbles: Bubble[] = [];
  if (t.conversation_id) {
    const supportId = await getSupportAccountId(db);
    const { data } = await db
      .from("messages")
      .select("id, sender_id, body, created_at")
      .eq("conversation_id", t.conversation_id)
      .order("created_at", { ascending: true })
      .limit(300);
    bubbles = (data ?? []).map((m) => ({ id: String(m.id), fromSupport: m.sender_id === supportId, body: m.body, at: m.created_at }));
  } else {
    const { data } = await db
      .from("support_replies")
      .select("id, body, sent, created_at")
      .eq("message_id", id)
      .order("created_at", { ascending: true });
    bubbles = [
      { id: "original", fromSupport: false, body: t.message, at: t.created_at },
      ...(data ?? []).map((r) => ({
        id: r.id as string,
        fromSupport: true,
        body: r.body as string,
        at: r.created_at as string,
        note: r.sent ? undefined : "Mailen blev ikke sendt",
      })),
    ];
  }

  const st = ticketStatus(t.status);
  const viaMessages = !!t.conversation_id;

  return (
    <main className="mx-auto max-w-3xl space-y-4 px-4 py-6">
      <Link href="/admin/support" className="inline-flex items-center gap-1 text-sm font-medium text-deep-700 hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Alle tickets
      </Link>

      <section className="space-y-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-mist-100">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-bold text-deep-950">{t.name}</h1>
          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${st.style}`}>{st.one}</span>
          <span className="flex items-center gap-1 text-xs text-deep-700">
            {viaMessages ? <MessageCircle className="h-3.5 w-3.5" aria-hidden /> : <Mail className="h-3.5 w-3.5" aria-hidden />}
            {viaMessages ? "Beskeder" : "Mail"}
          </span>
        </div>
        <dl className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
          <dt className="text-deep-700">Emne</dt>
          <dd>{SUPPORT_TOPICS.find((x) => x.key === t.topic)?.label ?? t.topic}</dd>
          <dt className="text-deep-700">Email</dt>
          <dd>
            <a href={`mailto:${t.email}`} className="underline">
              {t.email}
            </a>
          </dd>
          <dt className="text-deep-700">Profil</dt>
          <dd>
            {username ? (
              <Link href={`/u/${username}`} className="underline" target="_blank">
                @{username}
              </Link>
            ) : (
              "Gæst"
            )}
          </dd>
          <dt className="text-deep-700">Oprettet</dt>
          <dd>{dkDateTime(t.created_at)}</dd>
          {t.user_agent && (
            <>
              <dt className="text-deep-700">Browser</dt>
              <dd className="break-all text-xs text-deep-700">{t.user_agent}</dd>
            </>
          )}
        </dl>
        <div className="flex flex-wrap gap-2 border-t border-mist-100 pt-3">
          {TICKET_STATUS.filter((s) => s.key !== t.status).map((s) => (
            <form key={s.key} action={setTicketStatus}>
              <input type="hidden" name="ticket_id" value={t.id} />
              <input type="hidden" name="status" value={s.key} />
              <button className="rounded-lg px-3 py-1.5 text-sm font-medium text-deep-900 ring-1 ring-mist-100 hover:bg-mist-50">
                Markér som {s.one.toLowerCase()}
              </button>
            </form>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        {bubbles.map((b) => (
          <div key={b.id} className={`flex ${b.fromSupport ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-[15px] shadow-sm ${
                b.fromSupport ? "bg-deep-900 text-mist-50" : "bg-white text-deep-950 ring-1 ring-mist-100"
              }`}
            >
              <p className="whitespace-pre-wrap break-words">{b.body}</p>
              <p className={`mt-1 text-xs ${b.fromSupport ? "text-reed-300" : "text-deep-700"}`}>
                {b.fromSupport ? "FiskoMan Support" : t.name} · {dkDateTime(b.at)}
                {b.note && <span className="ml-1 font-semibold text-red-300">· {b.note}</span>}
              </p>
            </div>
          </div>
        ))}
      </section>

      <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-mist-100">
        <ReplyForm ticketId={t.id} viaMessages={viaMessages} />
      </section>
    </main>
  );
}
