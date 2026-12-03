// src/app/admin/support/actions.ts
// NY FIL. Admin: svar på en ticket og skift status.
// Ticket med samtale: svaret lægges i Beskeder som @fiskomansupport (brugeren får push). Ticket fra gæst: svaret sendes på mail.

"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient, requireSiteAdmin } from "@/lib/supabase/admin";
import { sendEmail, supportReplyEmail } from "@/lib/email";
import { getSupportAccountId } from "@/lib/support";

export type TicketState = { ok?: string; error?: string };

const isId = (v: string) => /^[0-9a-f-]{36}$/i.test(v);

export async function replyTicket(_prev: TicketState, form: FormData): Promise<TicketState> {
  const admin = await requireSiteAdmin();
  const id = String(form.get("ticket_id") ?? "");
  const body = String(form.get("body") ?? "").trim();
  if (!isId(id)) return { error: "Ukendt ticket." };
  if (!body) return { error: "Skriv et svar." };

  const db = createAdminClient();
  const { data: t } = await db
    .from("support_messages")
    .select("id, name, email, message, conversation_id")
    .eq("id", id)
    .maybeSingle();
  if (!t) return { error: "Ticketen findes ikke." };

  if (t.conversation_id) {
    if (body.length > 2000) return { error: "Svaret er for langt til Beskeder (max 2000 tegn)." };
    const supportId = await getSupportAccountId(db);
    if (!supportId) return { error: "Supportkontoen @fiskomansupport findes ikke." };
    const { error } = await db.from("messages").insert({ conversation_id: t.conversation_id, sender_id: supportId, body });
    if (error) return { error: "Svaret kunne ikke sendes." };
    // Triggeren sætter status til "besvaret"; sæt den også her, hvis ticketen var lukket
    await db.from("support_messages").update({ status: "besvaret", updated_at: new Date().toISOString() }).eq("id", id);
  } else {
    if (body.length > 8000) return { error: "Svaret er for langt." };
    const mail = supportReplyEmail(t.name, body, t.message);
    const sent = await sendEmail({ to: t.email, subject: mail.subject, html: mail.html, text: mail.text });
    await db.from("support_replies").insert({ message_id: id, admin_id: admin.id, body, sent });
    if (!sent) return { error: "Mailen kunne ikke sendes. Svaret er gemt – prøv igen eller skriv fra din egen mail." };
    await db.from("support_messages").update({ status: "besvaret", updated_at: new Date().toISOString() }).eq("id", id);
  }

  revalidatePath(`/admin/support/${id}`);
  revalidatePath("/admin/support");
  return { ok: t.conversation_id ? "Svaret er sendt i Beskeder." : "Svaret er sendt på mail." };
}

export async function setTicketStatus(form: FormData) {
  await requireSiteAdmin();
  const id = String(form.get("ticket_id") ?? "");
  const status = String(form.get("status") ?? "");
  if (!isId(id) || !["ny", "besvaret", "lukket"].includes(status)) return;
  const db = createAdminClient();
  await db.from("support_messages").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
  revalidatePath(`/admin/support/${id}`);
  revalidatePath("/admin/support");
}
