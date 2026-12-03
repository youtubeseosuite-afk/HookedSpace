// src/app/(app)/support/actions.ts
// NY FIL. Kontaktformularen: tjekker felterne, gemmer henvendelsen i support_messages og sender en mail til mick@fiskoman.dk.
// Svar på mailen går direkte til afsenderen (reply-to). Max 3 henvendelser pr. email i timen, og et skjult felt stopper simple spam-robotter.

"use server";

import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/email";
import { SUPPORT_TOPICS } from "./topics";

export type SupportState = { ok: boolean; error?: string; fields?: Record<string, string> };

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
  if (fields.message.length > 4000) return { ok: false, error: "Beskeden er for lang (max 4000 tegn).", fields };

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = (claims?.claims?.sub as string | undefined) ?? null;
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

  const { error } = await db.from("support_messages").insert({
    user_id: userId,
    name: fields.name,
    email: fields.email,
    topic: topic.key,
    message: fields.message,
    page,
    user_agent: userAgent,
  });
  if (error) return { ok: false, error: "Beskeden kunne ikke sendes. Prøv igen om lidt.", fields };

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
<p style="color:#557;font-size:13px;margin-top:20px">Svar direkte på denne mail for at skrive til ${esc(fields.name)}.</p></div>`,
    text: `${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n${fields.message}`,
  });

  return { ok: true };
}
