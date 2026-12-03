// src/app/api/push/route.ts
// OPDATERET (mails om auktioner: overbudt, vundet, tabt). Kaldes af databasen (Supabase-triggeren push_dispatch), når der kommer en ny notifikation eller besked.
// Tjekker den hemmelige nøgle (PUSH_WEBHOOK_SECRET), bygger teksten og sender push til modtagerens enheder.

import { NextResponse } from "next/server";
import { buildMessagePush, buildNotificationPush, sendPushToUser } from "@/lib/push";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSupportAccountId } from "@/lib/support";
import { sendAuctionEmail } from "@/lib/auction-email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const secret = process.env.PUSH_WEBHOOK_SECRET;
  if (!secret || request.headers.get("x-push-secret") !== secret) {
    return NextResponse.json({ error: "Ikke tilladt" }, { status: 401 });
  }

  let input: { table?: string; id?: string | number };
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Ugyldig forespørgsel" }, { status: 400 });
  }
  if (!input.id) return NextResponse.json({ error: "Mangler id" }, { status: 400 });

  // Mail om auktioner (overbudt, vundet, tabt) – uafhængigt af push
  if (input.table === "notifications") {
    try {
      await sendAuctionEmail(String(input.id));
    } catch (e) {
      console.error("auction email", e);
    }
  }

  const built =
    input.table === "notifications"
      ? await buildNotificationPush(String(input.id))
      : input.table === "messages"
        ? await buildMessagePush(input.id)
        : null;

  if (!built) return NextResponse.json({ sent: 0 });

  // Besked til supportkontoen: ingen logger ind på den, så push går til alle admins med link til ticketen
  if (input.table === "messages") {
    const db = createAdminClient();
    const supportId = await getSupportAccountId(db);
    if (supportId && built.userId === supportId) {
      const { data: msg } = await db.from("messages").select("conversation_id").eq("id", input.id).maybeSingle();
      const { data: ticket } = msg
        ? await db
            .from("support_messages")
            .select("id")
            .eq("conversation_id", msg.conversation_id)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle()
        : { data: null };
      const { data: admins } = await db.from("site_admins").select("user_id");
      const payload = {
        ...built.payload,
        title: `Support: ${built.payload.title}`,
        url: ticket ? `/admin/support/${ticket.id}` : "/admin/support",
        tag: `support-${msg?.conversation_id ?? "x"}`,
      };
      let sent = 0;
      for (const a of admins ?? []) sent += (await sendPushToUser(a.user_id as string, payload)).sent ?? 0;
      return NextResponse.json({ sent });
    }
  }

  const result = await sendPushToUser(built.userId, built.payload);
  return NextResponse.json(result);
}
