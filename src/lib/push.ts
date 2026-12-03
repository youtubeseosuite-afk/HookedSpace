// src/lib/push.ts
// OPDATERET (auction_lost). Bygger teksten til push-notifikationer og sender dem til alle brugerens enheder.
// Kun til serveren (bruger service role-nøglen og VAPID-nøglen). Bruges af /api/push.
// Enheder, der ikke længere findes (afinstalleret app, slået fra i browseren), slettes automatisk.

import webpush from "web-push";
import { createAdminClient } from "@/lib/supabase/admin";
import { levelByNumber } from "@/lib/flex";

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

function snippet(text: string | null | undefined, max = 100) {
  if (!text) return "";
  const t = text.replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max)}…` : t;
}

type Actor = { username: string; display_name: string | null } | null;
const nameOf = (a: Actor) => a?.display_name ?? a?.username ?? "Nogen";

// ---------- Notifikationer ----------
type NotificationRow = {
  id: string;
  user_id: string;
  type: string;
  post_id: string | null;
  flex_level: number | null;
  actor: Actor;
  post: { body: string | null } | null;
  comment: { body: string } | null;
  badge: { name: string } | null;
  challenge: { title: string } | null;
  group: { slug: string; name: string } | null;
  auction: { id: string; title: string } | null;
  article: { slug: string; category: string; title: string } | null;
  business: { id: string; slug: string; name: string; rejection_reason: string | null } | null;
};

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

  const name = nameOf(n.actor);
  const postUrl = n.post_id ? `/p/${n.post_id}` : "/notifikationer";
  const auctionTitle = n.auction?.title ?? "en auktion";
  const auctionUrl = n.auction ? `/auktioner/${n.auction.id}` : "/auktioner";

  let p: PushPayload;
  switch (n.type) {
    case "reaction":
      p = { title: `${name} gav dit opslag et Knæk og bræk 🎣`, body: snippet(n.post?.body), url: postUrl };
      break;
    case "comment":
      p = { title: `${name} kommenterede dit opslag`, body: snippet(n.comment?.body), url: postUrl };
      break;
    case "tag":
      p = { title: `${name} taggede dig i et opslag`, body: snippet(n.post?.body), url: postUrl };
      break;
    case "share":
      p = { title: `${name} delte dit opslag`, body: snippet(n.post?.body), url: postUrl };
      break;
    case "follow":
      p = { title: `${name} begyndte at følge dig`, body: "", url: n.actor ? `/u/${n.actor.username}` : "/notifikationer" };
      break;
    case "business_approved":
      p = {
        title: "Din virksomhedsside er godkendt 🎉",
        body: `${n.business?.name ?? "Siden"} er nu synlig for alle på FiskoMan.`,
        url: n.business ? `/v/${n.business.slug}` : "/virksomhed/ny",
      };
      break;
    case "business_admin":
      p = {
        title: `Du er administrator af ${n.business?.name ?? "en virksomhedsside"}`,
        body: `${name} har tilføjet dig. Du kan nu redigere siden og lave opslag som virksomheden.`,
        url: n.business?.id ? `/virksomhed/${n.business.id}` : "/virksomhed",
      };
      break;
    case "business_rejected":
      p = {
        title: "Din virksomhedsside blev ikke godkendt",
        body: n.business?.rejection_reason ?? "Se begrundelsen på FiskoMan.",
        url: "/virksomhed/ny",
      };
      break;
    case "referral":
      p = {
        title: `${name} er kommet med på FiskoMan`,
        body: "Din ven har lavet sit første opslag. Du har fået 10 Flex 🎣",
        url: n.actor ? `/u/${n.actor.username}` : "/flex",
      };
      break;
    case "article_comment":
      p = {
        title: `${name} kommenterede din artikel`,
        body: n.article?.title ?? "",
        url: n.article ? `/fiskeskole/${n.article.category}/${n.article.slug}#kommentarer` : "/fiskeskole",
      };
      break;
    case "badge":
      p = { title: "Nyt badge 🏅", body: n.badge?.name ?? "", url: "/notifikationer" };
      break;
    case "challenge":
      p = { title: "Udfordring gennemført", body: n.challenge?.title ?? "", url: "/feed" };
      break;
    case "flex_level": {
      const lvl = levelByNumber(n.flex_level);
      p = { title: "Stangen bøjer!", body: `Du har nået Flex-niveau ${lvl.level}: ${lvl.name}`, url: "/flex" };
      break;
    }
    case "group_request":
      p = {
        title: `${name} vil gerne være med i ${n.group?.name ?? "din gruppe"}`,
        body: "",
        url: n.group ? `/g/${n.group.slug}/admin` : "/grupper",
      };
      break;
    case "group_approved":
      p = { title: `Du er nu med i ${n.group?.name ?? "gruppen"}`, body: "", url: n.group ? `/g/${n.group.slug}` : "/grupper" };
      break;
    case "auction_outbid":
      p = { title: "Du er blevet overbudt", body: `${auctionTitle} – byd igen, før auktionen slutter.`, url: auctionUrl };
      break;
    case "auction_won":
      p = { title: "Du vandt auktionen 🎉", body: auctionTitle, url: `${auctionUrl}#handel` };
      break;
    case "auction_sold":
      p = { title: "Din vare er solgt", body: auctionTitle, url: `${auctionUrl}#handel` };
      break;
    case "auction_unsold":
      p = { title: "Auktionen sluttede uden bud", body: auctionTitle, url: auctionUrl };
      break;
    case "auction_lost":
      p = { title: "Auktionen er slut – du vandt ikke", body: auctionTitle, url: auctionUrl };
      break;
    case "auction_message":
      p = { title: `${name} har skrevet til dig`, body: `Om: ${auctionTitle}`, url: `${auctionUrl}#handel` };
      break;
    case "auction_rating":
      p = { title: `${name} har bedømt jeres handel`, body: auctionTitle, url: auctionUrl };
      break;
    default:
      p = { title: "FiskoMan", body: "Du har en ny notifikation", url: "/notifikationer" };
  }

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
