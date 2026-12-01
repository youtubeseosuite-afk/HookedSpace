// src/app/(app)/beskeder/[id]/page.tsx
// NY FIL. Én samtale: de seneste beskeder og feltet til at skrive. Kun de to deltagere kan åbne den (RLS).

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getConversation, type ChatMessage } from "@/lib/messages";
import Chat from "./chat";

export const metadata: Metadata = { title: "Besked", robots: { index: false, follow: false } };

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireProfile();
  const c = await getConversation(id, me.id);
  if (!c) notFound();

  const supabase = await createClient();
  const [{ data: rows }, { data: canSend }] = await Promise.all([
    supabase.from("messages").select("id, sender_id, body, created_at").eq("conversation_id", c.id).order("id", { ascending: false }).limit(100),
    supabase.rpc("can_send_message", { cid: c.id }),
  ]);
  const messages = ((rows ?? []) as ChatMessage[]).reverse();
  const myCount = messages.filter((m) => m.sender_id === me.id).length;

  return (
    <Chat
      conversationId={c.id}
      meId={me.id}
      other={c.other}
      initial={messages}
      incomingRequest={c.incomingRequest}
      outgoingRequest={c.status === "request" && !c.incomingRequest}
      requestLeft={Math.max(0, 3 - myCount)}
      initialCanSend={canSend === true}
    />
  );
}
