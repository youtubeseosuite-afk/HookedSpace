// src/app/api/push/route.ts
// NY FIL. Kaldes af databasen (Supabase-triggeren push_dispatch), når der kommer en ny notifikation eller besked.
// Tjekker den hemmelige nøgle (PUSH_WEBHOOK_SECRET), bygger teksten og sender push til modtagerens enheder.

import { NextResponse } from "next/server";
import { buildMessagePush, buildNotificationPush, sendPushToUser } from "@/lib/push";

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

  const built =
    input.table === "notifications"
      ? await buildNotificationPush(String(input.id))
      : input.table === "messages"
        ? await buildMessagePush(input.id)
        : null;

  if (!built) return NextResponse.json({ sent: 0 });

  const result = await sendPushToUser(built.userId, built.payload);
  return NextResponse.json(result);
}
