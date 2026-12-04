// src/app/api/panel/beskeder/route.ts
// NY FIL. De seneste samtaler til boksen i topbjælken. Anmodninger tælles for sig.

import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { listConversations } from "@/lib/messages";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const me = claims?.claims?.sub as string | undefined;
  if (!me) return NextResponse.json({ error: "login" }, { status: 401 });

  const all = await listConversations(me);
  const chats = all.filter((c) => !c.incomingRequest).slice(0, 10);
  const requests = all.filter((c) => c.incomingRequest).length;

  const items = chats.map((c) => {
    const name = c.other?.display_name ?? c.other?.username ?? "Slettet bruger";
    return {
      id: c.id,
      name,
      avatar: c.other?.avatar_url ?? null,
      initial: name.charAt(0).toUpperCase(),
      preview: `${c.last_sender_id === me ? "Dig: " : ""}${c.last_preview ?? ""}`,
      unread: !!c.unread,
      at: c.last_message_at,
    };
  });
  return NextResponse.json({ items, requests });
}
