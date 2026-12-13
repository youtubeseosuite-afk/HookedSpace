// src/app/(app)/support/actions.ts
// OPDATERET (kun for brugere, der er logget ind). Kontaktformularen: tjekker felterne og opretter en ticket i support_messages.
// Beskeden lægges også i en samtale med @fiskomansupport, så svaret kommer i Beskeder. Gæster afvises her på serveren,
// også hvis de sender formularen uden om siden. Du får en mail til mick@fiskoman.dk med link til ticketen.
// Max 3 henvendelser pr. email i timen, og et skjult felt stopper simple spam-robotter.

"use server";

import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/email";
import { SUPPORT_TOPICS } from "./topics";
import { ensureSupportConversation, getSupportAccountId } from "@/lib/support";

export type SupportState = { ok: boolean; error?: string; fields?: Record<string, string>; conversationId?: string | null };

const SUPPORT_TO = "mick@fiskoman.dk";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function sendSupport(_prev: SupportState, form: FormData): Promise<SupportState> {
  const get = (k: string) => String(form.get(k) ?? "").trim();
  const fields = { name: get("name"), email: get("email"), topic: get("topic"), message: get("message") };

  // Skjult felt: mennesker ser det ikke, robotter udfylder det. Lad som om det gik godt.
  if (get("website")) return { ok: true };

  if (!fields.name || fields.name.length > 80) return { ok: false, error: "Skriv dit navn.", fields };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email) || fields.email.length > 200)
    return { ok: false, error: "Skriv en gyldig email, så vi kan svare dig.", fields };
  const topic = SUPPORT_TOPICS.find((t) => t.key === fields.topic);
  if (!topic) return { ok: false, error: "Vælg hvad det handler om.", fields };
  if (fields.message.length < 10) return { ok: false, error: "Beskeden er for kort. Skriv lidt mere.", fields };
  if (fields.message.length > 2000) return { ok: false, error: "Beskeden er for lang (max 2000 tegn).", fields };

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = (claims?.claims?.sub as string | undefined) ?? null;
  if (!userId) return { ok: false, error: "Du skal være logget ind for at skrive til support.", fields };
  let username: string | null = null;
  if (userId) {
    const { data } = await supabase.from("profiles").select("username").eq("id", userId).maybeSingle();
    username = data?.username ?? null;
  }

  const db = createAdminClient();
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count } = await db
    .from("support_messages")
    .select("id", { count: "exact", head: true })
    .ilike("email", fields.email)
    .gte("created_at", since);
  if ((count ?? 0) >= 3) return { ok: false, error: "Du har allerede skrevet til os flere gange. Prøv igen om en time.", fields };

  const h = await headers();
  const page = get("page").slice(0, 300) || null;
  const userAgent = (h.get("user-agent") ?? "").slice(0, 400) || null;

  // Logget ind: find eller opret samtalen med supportkontoen
  let conversationId: string | null = null;
  const supportId = userId && username ? await getSupportAccountId(db) : null;
  if (userId && supportId && supportId !== userId) conversationId = await ensureSupportConversation(db, supportId, userId);

  const { data: ticket, error } = await db
    .from("support_messages")
    .insert({
      user_id: userId,
      name: fields.name,
      email: fields.email,
      topic: topic.key,
      message: fields.message,
      page,
      user_agent: userAgent,
      conversation_id: conversationId,
    })
    .select("id")
    .single();
  if (error || !ticket) return { ok: false, error: "Beskeden kunne ikke sendes. Prøv igen om lidt.", fields };

  // Beskeden i samtalen (efter ticketen, så den ikke opretter en ticket mere)
  if (conversationId && userId) {
    const { error: msgErr } = await db
      .from("messages")
      .insert({ conversation_id: conversationId, sender_id: userId, body: `${topic.label}: ${fields.message}`.slice(0, 2000) });
    if (msgErr) conversationId = null;
  }

  const rows = [
    ["Navn", fields.name],
    ["Email", fields.email],
    ["Bruger", username ? `@${username} – https://fiskoman.dk/u/${username}` : "Ikke logget ind"],
    ["Emne", topic.label],
    ["Side", page ?? "–"],
    ["Browser", userAgent ?? "–"],
  ];
  await sendEmail({
    to: SUPPORT_TO,
    replyTo: fields.email,
    subject: `Support: ${topic.label} – ${fields.name}`,
    html: `<div style="font-family:Arial,sans-serif;font-size:15px;color:#0b2233">
<table style="border-collapse:collapse;margin-bottom:16px">${rows
      .map(([k, v]) => `<tr><td style="padding:2px 12px 2px 0;color:#557"><b>${k}</b></td><td>${esc(v)}</td></tr>`)
      .join("")}</table>
<div style="white-space:pre-wrap;border-left:3px solid #f5b83d;padding-left:12px">${esc(fields.message)}</div>
<p style="margin-top:20px"><a href="https://fiskoman.dk/admin/support/${ticket.id}" style="color:#0b2233;font-weight:bold">Åbn ticketen i admin og svar</a></p></div>`,
    text: `${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n${fields.message}`,
  });

  return { ok: true, conversationId };
}
