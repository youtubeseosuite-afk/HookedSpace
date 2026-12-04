// src/lib/notification-text.ts
// NY FIL (flyttet fra push.ts). Laver titel, tekst og link til en notifikation. Bruges af push og af notifikations-boksen i topbjælken.

import { levelByNumber } from "@/lib/flex";

export type NotificationText = { title: string; body: string; url: string };

export function snippet(text: string | null | undefined, max = 100) {
  if (!text) return "";
  const t = text.replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max)}…` : t;
}

export type Actor = { username: string; display_name: string | null } | null;
export const nameOf = (a: Actor) => a?.display_name ?? a?.username ?? "Nogen";

// ---------- Notifikationer ----------
export type NotificationRow = {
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


export function describeNotification(n: NotificationRow): NotificationText {
  const name = nameOf(n.actor);
  const postUrl = n.post_id ? `/p/${n.post_id}` : "/notifikationer";
  const auctionTitle = n.auction?.title ?? "en auktion";
  const auctionUrl = n.auction ? `/auktioner/${n.auction.id}` : "/auktioner";

  let p: NotificationText;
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
    case "business_stocking":
      p = {
        title: `${n.business?.name ?? "En sø, du følger"} har sat fisk ud 🐟`,
        body: snippet(n.post?.body, 140),
        url: n.business?.slug ? `/v/${n.business.slug}` : postUrl,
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

  return p;
}
