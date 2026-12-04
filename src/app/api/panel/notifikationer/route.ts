// src/app/api/panel/notifikationer/route.ts
// NY FIL. De seneste 15 notifikationer til boksen i topbjælken (tekst, link, avatar, ulæst).
// Markerer dem som læst, når boksen er åbnet – ligesom siden /notifikationer.

import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { describeNotification, type NotificationRow } from "@/lib/notification-text";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) return NextResponse.json({ error: "login" }, { status: 401 });

  const { data } = await supabase
    .from("notifications")
    .select(
      `id, user_id, type, post_id, flex_level, read_at, created_at,
       actor:profiles!notifications_actor_id_fkey ( username, display_name, avatar_url ),
       post:posts!notifications_post_id_fkey ( body ),
       comment:post_comments!notifications_comment_id_fkey ( body ),
       badge:badges!notifications_badge_id_fkey ( name ),
       challenge:challenges!notifications_challenge_id_fkey ( title ),
       group:groups!notifications_group_id_fkey ( slug, name ),
       auction:auctions!notifications_auction_id_fkey ( id, title ),
       article:articles!notifications_article_id_fkey ( slug, category, title ),
       business:businesses!notifications_business_id_fkey ( id, slug, name, rejection_reason )`
    )
    .order("created_at", { ascending: false })
    .limit(15);

  type Row = NotificationRow & { read_at: string | null; created_at: string; actor: (NotificationRow["actor"] & { avatar_url?: string | null }) | null };
  const rows = (data ?? []) as unknown as Row[];

  const items = rows.map((n) => {
    const t = describeNotification(n);
    return {
      id: n.id,
      title: t.title,
      body: t.body,
      url: t.url,
      avatar: n.actor?.avatar_url ?? null,
      initial: (n.actor?.display_name ?? n.actor?.username ?? "F").charAt(0).toUpperCase(),
      unread: !n.read_at,
      at: n.created_at,
    };
  });

  if (rows.some((r) => !r.read_at)) {
    await supabase.from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null);
  }
  return NextResponse.json({ items });
}
