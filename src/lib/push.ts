// src/lib/push.ts
// OPDATERET (teksterne til notifikationer ligger nu i notification-text.ts). Bygger teksten til push-notifikationer og sender dem til alle brugerens enheder.
// Kun til serveren (bruger service role-nøglen og VAPID-nøglen). Bruges af /api/push.
// Enheder, der ikke længere findes (afinstalleret app, slået fra i browseren), slettes automatisk.

import webpush from "web-push";
import { createAdminClient } from "@/lib/supabase/admin";
import { describeNotification, snippet, nameOf, type Actor, type NotificationRow } from "@/lib/notification-text";

export type PushPayload = {
  title: string;
  body: string;
  url: string;
  tag?: string; // Samme tag erstatter den forrige notifikation (fx flere beskeder i samme samtale)
};

let configured = false;
function configure() {
  if (configured) return true;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return false;
  webpush.setVapidDetails("mailto:kontakt@fiskoman.dk", pub, priv);
  configured = true;
  return true;
}

export async function buildNotificationPush(id: string): Promise<{ userId: string; payload: PushPayload } | null> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("notifications")
    .select(
      `id, user_id, type, post_id, flex_level,
       actor:profiles!notifications_actor_id_fkey ( username, display_name ),
       post:posts!notifications_post_id_fkey ( body ),
       comment:post_comments!notifications_comment_id_fkey ( body ),
       badge:badges!notifications_badge_id_fkey ( name ),
       challenge:challenges!notifications_challenge_id_fkey ( title ),
       group:groups!notifications_group_id_fkey ( slug, name ),
       auction:auctions!notifications_auction_id_fkey ( id, title ),
       article:articles!notifications_article_id_fkey ( slug, category, title ),
       business:businesses!notifications_business_id_fkey ( id, slug, name, rejection_reason )`
    )
    .eq("id", id)
    .maybeSingle();

  const n = data as unknown as NotificationRow | null;
  if (!n) return null;

  const p = describeNotification(n);

  return { userId: n.user_id, payload: { ...p, tag: `n-${n.type}-${n.post_id ?? n.auction?.id ?? n.business?.slug ?? n.id}` } };
}

// ---------- Beskeder ----------
export async function buildMessagePush(id: number | string): Promise<{ userId: string; payload: PushPayload } | null> {
  const admin = createAdminClient();
  const { data: msg } = await admin
    .from("messages")
    .select("id, body, sender_id, conversation_id")
    .eq("id", id)
    .maybeSingle();
  if (!msg) return null;

  const { data: conv } = await admin
    .from("conversations")
    .select("id, user_a, user_b, status")
    .eq("id", msg.conversation_id)
    .maybeSingle();
  if (!conv || conv.status === "declined") return null;

  const recipient = conv.user_a === msg.sender_id ? conv.user_b : conv.user_a;
  const { data: sender } = await admin.from("profiles").select("username, display_name").eq("id", msg.sender_id).maybeSingle();
  const name = nameOf(sender as Actor);

  const payload: PushPayload =
    conv.status === "request"
      ? { title: "Ny beskedanmodning", body: `${name} vil gerne skrive med dig`, url: `/beskeder/${conv.id}` }
      : { title: name, body: snippet(msg.body, 140), url: `/beskeder/${conv.id}` };

  return { userId: recipient, payload: { ...payload, tag: `m-${conv.id}` } };
}

// ---------- Afsendelse ----------
export async function sendPushToUser(userId: string, payload: PushPayload) {
  if (!configure()) return { sent: 0, reason: "VAPID-nøgler mangler i Vercel" };

  const admin = createAdminClient();
  const { data: subs } = await admin.from("push_subscriptions").select("id, endpoint, p256dh, auth").eq("user_id", userId);
  if (!subs?.length) return { sent: 0 };

  const body = JSON.stringify(payload);
  const dead: string[] = [];
  let sent = 0;

  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, body, {
          TTL: 60 * 60 * 24,
          urgency: "normal",
        });
        sent++;
      } catch (err) {
        const status = (err as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) dead.push(s.id); // Enheden findes ikke længere
      }
    })
  );

  if (dead.length) await admin.from("push_subscriptions").delete().in("id", dead);
  return { sent };
}
