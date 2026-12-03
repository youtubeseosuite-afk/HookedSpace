// src/lib/auction-email.ts
// NY FIL. Mails om auktioner: overbudt, vundet og tabt. Kaldes fra /api/push, når notifikationen oprettes.
// Sendes ikke, hvis brugeren har slået mails om auktioner fra (profiles.email_auctions).
// Overbudt: højst én mail pr. auktion pr. 30 min, så en budkrig ikke fylder indbakken – og ingen mail, hvis auktionen allerede er solgt.

import { createAdminClient } from "@/lib/supabase/admin";
import { emailLayout, sendEmail } from "@/lib/email";
import { auctionImageUrl, kr } from "@/lib/auction-options";

const SITE = "https://fiskoman.dk";
const TYPES = ["auction_outbid", "auction_won", "auction_lost"] as const;
type MailType = (typeof TYPES)[number];

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function endsText(iso: string) {
  return new Date(iso).toLocaleString("da-DK", {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Copenhagen",
  });
}

export async function sendAuctionEmail(notificationId: string) {
  const db = createAdminClient();
  const { data: n } = await db
    .from("notifications")
    .select("id, user_id, type, auction_id, created_at")
    .eq("id", notificationId)
    .maybeSingle();
  if (!n || !n.auction_id || !TYPES.includes(n.type as MailType)) return;
  const type = n.type as MailType;

  const [{ data: profile }, { data: auction }, { data: img }] = await Promise.all([
    db.from("profiles").select("display_name, username, email_auctions").eq("id", n.user_id).maybeSingle(),
    db.from("auctions").select("id, title, status, current_price, final_price, ends_at").eq("id", n.auction_id).maybeSingle(),
    db.from("auction_images").select("storage_path").eq("auction_id", n.auction_id).order("position").limit(1).maybeSingle(),
  ]);
  if (!profile || !auction || profile.email_auctions === false) return;

  if (type === "auction_outbid") {
    if (auction.status !== "active") return;
    const since = new Date(new Date(n.created_at).getTime() - 30 * 60 * 1000).toISOString();
    const { count } = await db
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", n.user_id)
      .eq("auction_id", n.auction_id)
      .eq("type", "auction_outbid")
      .neq("id", n.id)
      .gte("created_at", since)
      .lte("created_at", n.created_at);
    if ((count ?? 0) > 0) return;
  }

  const { data: u } = await db.auth.admin.getUserById(n.user_id);
  const to = u?.user?.email;
  if (!to) return;

  const first = (profile.display_name ?? profile.username ?? "").split(" ")[0] || "der";
  const title = esc(auction.title);
  const url = `${SITE}/auktioner/${auction.id}`;
  const price = kr(auction.final_price ?? auction.current_price);
  const image = img?.storage_path
    ? `<img src="${auctionImageUrl(img.storage_path)}" width="496" alt="" style="display:block;width:100%;max-width:496px;height:auto;border-radius:10px;margin:0 0 16px 0;">`
    : "";

  const mail =
    type === "auction_outbid"
      ? {
          subject: `Du er blevet overbudt på ${auction.title}`,
          heading: "Du er blevet overbudt",
          paragraphs: [
            `${image}Hej ${esc(first)}. Nogen har budt over dig på <b>${title}</b>.`,
            `Højeste bud er nu <b>${price}</b>. Auktionen slutter ${endsText(auction.ends_at)}.`,
          ],
          button: { label: "Byd igen", url },
        }
      : type === "auction_won"
        ? {
            subject: `Du vandt ${auction.title} 🎉`,
            heading: "Tillykke – du vandt auktionen!",
            paragraphs: [
              `${image}Hej ${esc(first)}. Du har vundet <b>${title}</b> for <b>${price}</b>.`,
              "Skriv til sælgeren på auktionssiden for at aftale betaling og levering.",
            ],
            button: { label: "Skriv til sælgeren", url: `${url}#handel` },
          }
        : {
            subject: `Auktionen på ${auction.title} er slut`,
            heading: "Du vandt desværre ikke",
            paragraphs: [
              `${image}Hej ${esc(first)}. Auktionen på <b>${title}</b> er slut, og en anden bød højest (${price}).`,
              "Der kommer hele tiden nyt grej på GrejAuktionen – måske er det næste lige dit.",
            ],
            button: { label: "Se andre auktioner", url: `${SITE}/auktioner` },
          };

  const after = `Vil du ikke have mails om auktioner? Slå dem fra under <a href="${SITE}/indstillinger" style="color:#6b7f87;">Indstillinger</a>.`;

  await sendEmail({
    to,
    subject: mail.subject,
    html: emailLayout({ heading: mail.heading, paragraphs: mail.paragraphs, button: mail.button, after }),
    text: `${mail.heading}\n\n${auction.title} – ${price}\n\n${mail.button.label}: ${mail.button.url}\n\nSlå mails om auktioner fra under Indstillinger: ${SITE}/indstillinger`,
  });
}
