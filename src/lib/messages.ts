// src/lib/messages.ts
// NY FIL. Beskeder (indbakke): typer, hentning af samtaler med den anden deltager, og tidsformat.
// Row Level Security bestemmer, hvad man må se: kun egne samtaler, ikke med blokerede.

import { createClient } from "@/lib/supabase/server";

export type Person = { id: string; username: string; display_name: string | null; avatar_url: string | null };

export type Conversation = {
  id: string;
  status: "active" | "request" | "declined";
  requested_by: string | null;
  last_message_at: string | null;
  last_sender_id: string | null;
  last_preview: string | null;
  unread: boolean;
  other: Person | null;
  // Anmodning sendt til mig (som jeg skal svare på)
  incomingRequest: boolean;
};

export type ChatMessage = { id: number; sender_id: string; body: string; created_at: string };

const SELECT = `id, status, requested_by, user_a, user_b, last_message_at, last_sender_id, last_preview, a_read_at, b_read_at, created_at,
  a:profiles!conversations_user_a_fkey ( id, username, display_name, avatar_url ),
  b:profiles!conversations_user_b_fkey ( id, username, display_name, avatar_url )`;

type Raw = {
  id: string;
  status: Conversation["status"];
  requested_by: string | null;
  user_a: string;
  user_b: string;
  last_message_at: string | null;
  last_sender_id: string | null;
  last_preview: string | null;
  a_read_at: string | null;
  b_read_at: string | null;
  created_at: string;
  a: Person | null;
  b: Person | null;
};

function map(r: Raw, me: string): Conversation {
  const iAmA = r.user_a === me;
  const readAt = iAmA ? r.a_read_at : r.b_read_at;
  return {
    id: r.id,
    // En afvist anmodning vises for afsenderen som "venter" (de skal ikke vide, den er afvist)
    status: r.status === "declined" ? "request" : r.status,
    requested_by: r.requested_by,
    last_message_at: r.last_message_at,
    last_sender_id: r.last_sender_id,
    last_preview: r.last_preview,
    unread: !!r.last_message_at && r.last_sender_id !== me && (!readAt || r.last_message_at > readAt),
    other: iAmA ? r.b : r.a,
    incomingRequest: r.status === "request" && r.requested_by !== me,
  };
}

export async function listConversations(me: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("conversations")
    .select(SELECT)
    .not("last_message_at", "is", null)
    .order("last_message_at", { ascending: false })
    .limit(200);
  if (error) console.error("listConversations", error);
  return ((data ?? []) as unknown as Raw[]).map((r) => map(r, me));
}

export async function getConversation(id: string, me: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("conversations").select(SELECT).eq("id", id).maybeSingle();
  return data ? map(data as unknown as Raw, me) : null;
}

export function timeShort(iso: string) {
  const d = new Date(iso);
  const s = (Date.now() - d.getTime()) / 1000;
  if (s < 60) return "nu";
  if (s < 3600) return `${Math.floor(s / 60)} min`;
  const opts: Intl.DateTimeFormatOptions = { timeZone: "Europe/Copenhagen" };
  if (s < 86400 && new Date().toDateString() === d.toDateString())
    return d.toLocaleTimeString("da-DK", { ...opts, hour: "2-digit", minute: "2-digit" });
  if (s < 7 * 86400) return d.toLocaleDateString("da-DK", { ...opts, weekday: "short" });
  return d.toLocaleDateString("da-DK", { ...opts, day: "numeric", month: "short" });
}
