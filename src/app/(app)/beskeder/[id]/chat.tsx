// src/app/(app)/beskeder/[id]/chat.tsx
// OPDATERET (fast højde også på desktop, hvor der nu er en topbjælke). Samtalen i browseren: beskeder som bobler, nye beskeder med det samme (Supabase Realtime, og hvert 20. sek. som reserve),
// send med Enter, markér som læst, og godkend/afvis en beskedanmodning.

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Send, Check, X, MoreHorizontal, Flag, UserX } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { blockUser } from "@/lib/blocks";
import ReportDialog from "@/components/report-dialog";

type Msg = { id: number; sender_id: string; body: string; created_at: string };
type Person = { id: string; username: string; display_name: string | null; avatar_url: string | null } | null;

function timeText(iso: string) {
  const d = new Date(iso);
  const today = new Date().toDateString() === d.toDateString();
  return d.toLocaleString("da-DK", {
    timeZone: "Europe/Copenhagen",
    ...(today ? {} : { day: "numeric", month: "short" }),
    hour: "2-digit",
    minute: "2-digit",
  });
}

function Avatar({ p, size = 40 }: { p: Person; size?: number }) {
  const name = p?.display_name ?? p?.username ?? "?";
  const style = { width: size, height: size };
  if (p?.avatar_url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={p.avatar_url} alt="" style={style} className="shrink-0 rounded-full object-cover" referrerPolicy="no-referrer" />;
  }
  return (
    <span style={style} className="flex shrink-0 items-center justify-center rounded-full bg-reed-500 text-sm font-semibold text-white">
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

export default function Chat({
  conversationId,
  meId,
  other,
  initial,
  incomingRequest,
  outgoingRequest,
  requestLeft,
  initialCanSend,
}: {
  conversationId: string;
  meId: string;
  other: Person;
  initial: Msg[];
  incomingRequest: boolean;
  outgoingRequest: boolean;
  requestLeft: number;
  initialCanSend: boolean;
}) {
  const router = useRouter();
  const [messages, setMessages] = useState<Msg[]>(initial);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [left, setLeft] = useState(requestLeft);
  const [canSend, setCanSend] = useState(initialCanSend);
  const [pendingIncoming, setPendingIncoming] = useState(incomingRequest);
  const [answering, setAnswering] = useState(false);
  const [menu, setMenu] = useState(false);
  const [reporting, setReporting] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const lastId = useRef(initial.at(-1)?.id ?? 0);

  const name = other?.display_name ?? other?.username ?? "Slettet bruger";

  const add = useCallback((rows: Msg[]) => {
    if (rows.length === 0) return;
    setMessages((cur) => {
      const seen = new Set(cur.map((m) => m.id));
      const next = [...cur, ...rows.filter((r) => !seen.has(r.id))].sort((a, b) => a.id - b.id);
      lastId.current = next.at(-1)?.id ?? lastId.current;
      return next;
    });
  }, []);

  const markRead = useCallback(() => {
    if (pendingIncoming) return; // Afsenderen må ikke kunne se, at en anmodning er læst
    createClient()
      .rpc("mark_conversation_read", { p_conversation: conversationId })
      .then(() => {});
  }, [conversationId, pendingIncoming]);

  // Realtime + reserve-hentning
  useEffect(() => {
    const supabase = createClient();
    const fetchNew = async () => {
      const { data } = await supabase
        .from("messages")
        .select("id, sender_id, body, created_at")
        .eq("conversation_id", conversationId)
        .gt("id", lastId.current)
        .order("id")
        .limit(100);
      if (data?.length) {
        add(data as Msg[]);
        markRead();
      }
    };
    const channel = supabase
      .channel(`samtale-${conversationId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` },
        (payload) => {
          add([payload.new as Msg]);
          if ((payload.new as Msg).sender_id !== meId) markRead();
        }
      )
      .subscribe();
    const poll = setInterval(() => !document.hidden && fetchNew(), 20_000);
    const onVisible = () => document.visibilityState === "visible" && fetchNew();
    document.addEventListener("visibilitychange", onVisible);
    markRead();
    return () => {
      clearInterval(poll);
      document.removeEventListener("visibilitychange", onVisible);
      supabase.removeChannel(channel);
    };
  }, [conversationId, meId, add, markRead]);

  // Rul ned til nyeste
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages.length]);

  async function send() {
    const body = text.trim();
    if (!body || sending || !canSend) return;
    setSending(true);
    setError(null);
    const { data, error: err } = await createClient()
      .from("messages")
      .insert({ conversation_id: conversationId, sender_id: meId, body })
      .select("id, sender_id, body, created_at")
      .single()
      .then(
        (r) => r,
        () => ({ data: null, error: new Error("offline") })
      );
    setSending(false);
    if (err || !data) {
      setError(outgoingRequest && left <= 0 ? "Du kan ikke sende flere beskeder, før der er svaret." : "Beskeden kunne ikke sendes. Prøv igen.");
      return;
    }
    add([data as Msg]);
    setText("");
    if (outgoingRequest) {
      const n = left - 1;
      setLeft(n);
      if (n <= 0) setCanSend(false);
    }
  }

  async function block() {
    if (!other) return;
    setMenu(false);
    if (!window.confirm(`Bloker ${name}? I kan ikke længere skrive sammen eller se hinandens opslag. ${name} får ikke besked.`)) return;
    const err = await blockUser(other.id);
    if (err) return setError(err);
    router.push("/beskeder");
    router.refresh();
  }

  async function respond(accept: boolean) {
    setAnswering(true);
    const { error: err } = await createClient().rpc("respond_message_request", { p_conversation: conversationId, p_accept: accept });
    setAnswering(false);
    if (err) return setError("Det mislykkedes. Prøv igen.");
    if (!accept) {
      router.push("/beskeder?fane=anmodninger");
      router.refresh();
      return;
    }
    setPendingIncoming(false);
    setCanSend(true);
    createClient().rpc("mark_conversation_read", { p_conversation: conversationId }).then(() => {});
    router.refresh();
  }

  return (
    <main className="mx-auto flex h-[calc(100dvh-3.5rem)] max-w-2xl flex-col px-0 sm:px-4 sm:py-4">
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-white shadow-sm ring-1 ring-mist-100 sm:rounded-2xl">
        {/* Top */}
        <header className="flex items-center gap-3 border-b border-mist-100 p-3">
          <Link href={pendingIncoming ? "/beskeder?fane=anmodninger" : "/beskeder"} aria-label="Tilbage til beskeder" className="rounded-full p-1.5 text-deep-800 hover:bg-mist-100">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          {other?.username ? (
            <Link href={`/u/${other.username}`} className="flex min-w-0 items-center gap-2.5">
              <Avatar p={other} />
              <span className="min-w-0">
                <span className="block truncate font-semibold text-deep-950">{name}</span>
                <span className="block truncate text-xs text-deep-700">@{other.username}</span>
              </span>
            </Link>
          ) : (
            <span className="font-semibold text-deep-950">{name}</span>
          )}
          <div className="relative ml-auto">
            <button
              type="button"
              onClick={() => setMenu((v) => !v)}
              aria-label="Flere valg"
              aria-expanded={menu}
              className="rounded-full p-2 text-deep-800 hover:bg-mist-100"
            >
              <MoreHorizontal className="h-5 w-5" />
            </button>
            {menu && (
              <div className="absolute right-0 top-full z-20 mt-1 w-52 overflow-hidden rounded-xl bg-white py-1 shadow-lg ring-1 ring-mist-100">
                <button
                  type="button"
                  onClick={() => {
                    setMenu(false);
                    setReporting(true);
                  }}
                  className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-deep-900 hover:bg-mist-50"
                >
                  <Flag className="h-4 w-4" aria-hidden /> Rapportér samtale
                </button>
                {other && (
                  <button type="button" onClick={block} className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-red-700 hover:bg-red-50">
                    <UserX className="h-4 w-4" aria-hidden /> Bloker {name}
                  </button>
                )}
              </div>
            )}
          </div>
        </header>

        {/* Beskeder */}
        <div ref={listRef} className="min-h-0 flex-1 space-y-2 overflow-y-auto p-4">
          {messages.length === 0 ? (
            <p className="py-8 text-center text-sm text-deep-700">
              {outgoingRequest
                ? `I følger ikke hinanden, så din besked bliver sendt som en anmodning. Du kan sende ${left} beskeder, før ${name} svarer.`
                : `Skriv den første besked til ${name}.`}
            </p>
          ) : (
            messages.map((m) => {
              const mine = m.sender_id === meId;
              return (
                <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-[15px] ${mine ? "rounded-br-sm bg-deep-900 text-mist-50" : "rounded-bl-sm bg-mist-100 text-deep-950"}`}>
                    <p className="whitespace-pre-wrap break-words">{m.body}</p>
                    <p className={`mt-0.5 text-[11px] ${mine ? "text-reed-300" : "text-deep-700"}`}>{timeText(m.created_at)}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Anmodning til mig */}
        {pendingIncoming ? (
          <div className="space-y-2 border-t border-mist-100 bg-mist-50 p-4">
            <p className="text-sm text-deep-900">
              <b>{name}</b> vil gerne skrive med dig. I følger ikke hinanden. Godkender du, kan I skrive frit. Afviser du, får {name} ikke besked.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => respond(true)}
                disabled={answering}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-deep-900 px-4 py-2.5 text-sm font-bold text-mist-50 hover:bg-deep-800 disabled:opacity-60"
              >
                {answering ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Godkend
              </button>
              <button
                type="button"
                onClick={() => respond(false)}
                disabled={answering}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-deep-900 ring-1 ring-mist-100 hover:bg-mist-100 disabled:opacity-60"
              >
                <X className="h-4 w-4" /> Afvis
              </button>
            </div>
          </div>
        ) : canSend ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="border-t border-mist-100 p-3"
          >
            {outgoingRequest && messages.length > 0 && (
              <p className="mb-2 text-xs text-deep-700">
                Venter på svar. Du kan sende {left} {left === 1 ? "besked" : "beskeder"} mere.
              </p>
            )}
            <div className="flex items-end gap-2">
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                rows={1}
                maxLength={2000}
                placeholder={`Skriv til ${name}…`}
                aria-label="Skriv en besked"
                className="max-h-32 min-h-[42px] flex-1 resize-none rounded-2xl bg-mist-100 px-4 py-2.5 text-[15px] text-deep-950 outline-none focus:bg-mist-50 focus:ring-1 focus:ring-deep-700"
              />
              <button
                type="submit"
                disabled={!text.trim() || sending}
                aria-label="Send besked"
                className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full bg-deep-900 text-mist-50 hover:bg-deep-800 disabled:opacity-40"
              >
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </button>
            </div>
          </form>
        ) : (
          <p className="border-t border-mist-100 bg-mist-50 p-4 text-center text-sm text-deep-700">
            {outgoingRequest ? `Venter på, at ${name} svarer på din anmodning.` : "Du kan ikke skrive i denne samtale."}
          </p>
        )}
        {error && <p className="px-4 pb-3 text-xs text-red-700">{error}</p>}
      </div>
      {reporting && <ReportDialog targetType="message" targetId={conversationId} onClose={() => setReporting(false)} />}
    </main>
  );
}
