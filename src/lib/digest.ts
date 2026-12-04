// src/lib/digest.ts
// OPDATERET (afsnit nederst om hvad man kan på FiskoMan). "Ugen på FiskoMan": ugentlig nyhedsmail til dem, der har sagt ja (email_prefs.news).
// Indhold: ugens mest populære offentlige fangster, nye artikler fra Fiskeskolen og auktioner der slutter snart.
// Hver mail har et personligt afmeldingslink. Ingen får den to gange inden for 6 dage (email_prefs.last_digest_at).

import { createAdminClient } from "@/lib/supabase/admin";
import { emailLayout, sendEmailBatch, type BatchMail } from "@/lib/email";
import { postImageUrl } from "@/lib/posts";
import { articleImageUrl, articlePath } from "@/lib/article-options";
import { auctionImageUrl, kr } from "@/lib/auction-options";
import { unsubscribeUrl } from "@/lib/email-consent";

const SITE = "https://fiskoman.dk";
const DAY = 24 * 60 * 60 * 1000;

type DigestPost = { id: string; body: string; image: string | null; author: string; reactions: number; species: string | null };
type DigestArticle = { title: string; teaser: string | null; url: string; image: string | null };
type DigestAuction = { title: string; url: string; image: string | null; price: string; ends: string };
export type DigestContent = { posts: DigestPost[]; articles: DigestArticle[]; auctions: DigestAuction[] };

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);

export async function buildDigest(): Promise<DigestContent> {
  const db = createAdminClient();
  const since = new Date(Date.now() - 7 * DAY).toISOString();
  const now = new Date().toISOString();

  const [postsRes, articlesRes, auctionsRes] = await Promise.all([
    db
      .from("posts")
      .select(
        "id, body, created_at, author:profiles!posts_user_id_fkey ( username, display_name ), species:species!posts_species_id_fkey ( name ), post_images ( storage_path, position ), post_reactions ( count )"
      )
      .eq("visibility", "public")
      .is("group_id", null)
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(300),
    db
      .from("articles")
      .select("slug, category, title, teaser, cover_path")
      .eq("status", "published")
      .gte("published_at", since)
      .lte("published_at", now)
      .order("published_at", { ascending: false })
      .limit(3),
    db
      .from("auctions")
      .select("id, title, current_price, start_price, ends_at, auction_images ( storage_path, position )")
      .eq("status", "active")
      .gt("ends_at", now)
      .lte("ends_at", new Date(Date.now() + 7 * DAY).toISOString())
      .order("bid_count", { ascending: false })
      .limit(3),
  ]);

  type PRow = {
    id: string;
    body: string | null;
    author: { username: string | null; display_name: string | null } | null;
    species: { name: string } | null;
    post_images: { storage_path: string; position: number }[] | null;
    post_reactions: { count: number }[] | null;
  };
  const posts = ((postsRes.data ?? []) as unknown as PRow[])
    .filter((p) => (p.post_images ?? []).length > 0) // kun opslag med billede – de gør sig bedst i en mail
    .map((p) => {
      const img = [...(p.post_images ?? [])].sort((a, b) => a.position - b.position)[0];
      return {
        id: p.id,
        body: cut((p.body ?? "").replace(/\s+/g, " ").trim(), 110),
        image: img ? postImageUrl(img.storage_path) : null,
        author: p.author?.display_name ?? p.author?.username ?? "En fisker",
        reactions: p.post_reactions?.[0]?.count ?? 0,
        species: p.species?.name ?? null,
      };
    })
    .sort((a, b) => b.reactions - a.reactions)
    .slice(0, 4);

  const articles = (articlesRes.data ?? []).map((a) => ({
    title: a.title as string,
    teaser: (a.teaser as string | null) ?? null,
    url: `${SITE}${articlePath(a as { category: string; slug: string })}`,
    image: a.cover_path ? articleImageUrl(a.cover_path as string) : null,
  }));

  type ARow = { id: string; title: string; current_price: number | null; start_price: number; ends_at: string; auction_images: { storage_path: string; position: number }[] | null };
  const auctions = ((auctionsRes.data ?? []) as unknown as ARow[]).map((a) => {
    const img = [...(a.auction_images ?? [])].sort((x, y) => x.position - y.position)[0];
    return {
      title: a.title,
      url: `${SITE}/auktioner/${a.id}`,
      image: img ? auctionImageUrl(img.storage_path) : null,
      price: kr(a.current_price ?? a.start_price),
      ends: new Date(a.ends_at).toLocaleString("da-DK", { weekday: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Copenhagen" }),
    };
  });

  return { posts, articles, auctions };
}

export const digestIsEmpty = (c: DigestContent) => c.posts.length + c.articles.length + c.auctions.length === 0;

// ---------- HTML ----------
const h2 = (t: string) =>
  `<h2 style="margin:26px 0 12px 0;font-size:19px;line-height:24px;color:#0b2230;font-family:Arial,Helvetica,sans-serif;">${t}</h2>`;

function card(href: string, image: string | null, title: string, sub: string) {
  const img = image
    ? `<a href="${href}"><img src="${image}" width="496" alt="" style="display:block;width:100%;max-width:496px;height:auto;border-radius:10px 10px 0 0;"></a>`
    : "";
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 14px 0;border:1px solid #e1e8e5;border-radius:10px;">
<tr><td>${img}</td></tr>
<tr><td style="padding:12px 14px;font-family:Arial,Helvetica,sans-serif;">
<a href="${href}" style="font-size:16px;line-height:22px;font-weight:bold;color:#0b2230;text-decoration:none;">${title}</a>
<div style="margin-top:4px;font-size:14px;line-height:20px;color:#557079;">${sub}</div>
</td></tr></table>`;
}

// Fast afsnit nederst: hvad man kan på FiskoMan, med links
const ABOUT: [string, string, string][] = [
  ["📸", "Del dine fangster", "Læg billeder op med art, vægt og længde, og få Knæk og bræk fra andre fiskere."],
  ["👥", "Følg andre fiskere", "Se fangster og ture fra folk i dit område og fra dem du kender."],
  ["🏕️", "Grupper", "Find eller start en gruppe for din forening, dit vand eller din fiskemakker-flok."],
  ["📚", "Fiskeskolen", "Guides til teknik, grej, arter og fiskevande – skrevet til lystfiskere."],
  ["🔨", "GrejAuktionen", "Køb og sælg brugt fiskegrej til andre lystfiskere."],
  ["📍", "Put & Take og butikker", "Find søer, grejbutikker, foreninger og fiskeguider nær dig."],
  ["🏆", "Badges og Flex", "Saml badges, sæt personlige rekorder og stig i Flex, når andre kan lide dine opslag."],
];
const ABOUT_LINKS = ["/post/ny", "/soeg", "/grupper", "/fiskeskole", "/auktioner", "/virksomheder", "/flex"];

const ABOUT_HTML =
  h2("Det kan du på FiskoMan") +
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f2f6f4;border-radius:10px;">` +
  ABOUT.map(
    ([icon, title, text], i) => `<tr><td valign="top" style="padding:12px 0 0 14px;width:28px;font-size:20px;line-height:22px;">${icon}</td>
<td style="padding:12px 14px 0 10px;font-family:Arial,Helvetica,sans-serif;">
<a href="${SITE}${ABOUT_LINKS[i]}" style="font-size:15px;line-height:20px;font-weight:bold;color:#0b2230;text-decoration:none;">${title}</a>
<div style="font-size:14px;line-height:20px;color:#557079;padding-bottom:${i === ABOUT.length - 1 ? 14 : 0}px;">${text}</div></td></tr>`
  ).join("") +
  `</table>
<p style="margin:12px 0 0 0;font-size:14px;line-height:20px;color:#557079;font-family:Arial,Helvetica,sans-serif;">Kender du nogen, der fisker? Del dit invitationslink fra menuen <b>Inviter venner</b> – så får du Flex, når de opretter sig.</p>`;

export function renderDigest(c: DigestContent, firstName: string, unsubscribe: string) {
  const parts: string[] = [];
  parts.push(`Hej ${esc(firstName)}. Her er det bedste fra FiskoMan i den forgangne uge.`);

  let body = "";
  if (c.posts.length) {
    body += h2("🎣 Ugens fangster");
    body += c.posts
      .map((p) =>
        card(
          `${SITE}/p/${p.id}`,
          p.image,
          esc(p.species ? `${p.species} – ${p.author}` : p.author),
          `${p.body ? esc(p.body) + " · " : ""}${p.reactions} Knæk og bræk`
        )
      )
      .join("");
  }
  if (c.articles.length) {
    body += h2("📚 Nyt i Fiskeskolen");
    body += c.articles.map((a) => card(a.url, a.image, esc(a.title), esc(a.teaser ? cut(a.teaser, 140) : "Læs artiklen"))).join("");
  }
  if (c.auctions.length) {
    body += h2("🔨 Slutter snart på GrejAuktionen");
    body += c.auctions.map((a) => card(a.url, a.image, esc(a.title), `${esc(a.price)} · slutter ${esc(a.ends)}`)).join("");
  }
  parts.push(body);
  parts.push(ABOUT_HTML);

  return emailLayout({
    heading: "Ugen på FiskoMan",
    paragraphs: parts,
    button: { label: "Se mere på FiskoMan", url: `${SITE}/feed` },
    after: `Du får denne mail, fordi du har sagt ja til nyhedsmails fra FiskoMan. <a href="${unsubscribe}" style="color:#6b7f87;">Afmeld nyhedsmails</a>.`,
  });
}

function renderText(c: DigestContent, unsubscribe: string) {
  const lines = ["Ugen på FiskoMan", ""];
  if (c.posts.length) lines.push("Ugens fangster:", ...c.posts.map((p) => `- ${p.author}: ${SITE}/p/${p.id}`), "");
  if (c.articles.length) lines.push("Nyt i Fiskeskolen:", ...c.articles.map((a) => `- ${a.title}: ${a.url}`), "");
  if (c.auctions.length) lines.push("Slutter snart:", ...c.auctions.map((a) => `- ${a.title} (${a.price}): ${a.url}`), "");
  lines.push("Det kan du på FiskoMan:", ...ABOUT.map(([, t, d], i) => `- ${t}: ${d} ${SITE}${ABOUT_LINKS[i]}`), "");
  lines.push(`Afmeld nyhedsmails: ${unsubscribe}`);
  return lines.join("\n");
}

// ---------- Udsendelse ----------
type Recipient = { userId: string; email: string; firstName: string; token: string };

async function recipients(onlyUserId?: string): Promise<Recipient[]> {
  const db = createAdminClient();
  let q = db.from("email_prefs").select("user_id, unsubscribe_token, last_digest_at").limit(5000);
  if (onlyUserId) q = q.eq("user_id", onlyUserId);
  else q = q.eq("news", true);
  const { data } = await q;
  const cutoff = Date.now() - 6 * DAY;
  const rows = (data ?? []).filter((r) => onlyUserId || !r.last_digest_at || new Date(r.last_digest_at as string).getTime() < cutoff);
  if (!rows.length) return [];

  const ids = rows.map((r) => r.user_id as string);
  const { data: profiles } = await db.from("profiles").select("id, username, display_name").in("id", ids);
  const nameOf = new Map((profiles ?? []).map((p) => [p.id as string, (p.display_name ?? p.username ?? "") as string]));

  const out: Recipient[] = [];
  for (const r of rows) {
    const { data: u } = await db.auth.admin.getUserById(r.user_id as string);
    const email = u?.user?.email;
    if (!email || u?.user?.banned_until) continue;
    out.push({
      userId: r.user_id as string,
      email,
      firstName: (nameOf.get(r.user_id as string) ?? "").split(" ")[0] || "fisker",
      token: r.unsubscribe_token as string,
    });
  }
  return out;
}

// Send til alle med samtykke. test = kun til én bruger (admin), og last_digest_at røres ikke.
export async function sendDigest({ testUserId }: { testUserId?: string } = {}) {
  const content = await buildDigest();
  if (digestIsEmpty(content)) return { sent: 0, skipped: "Intet nyt i ugen" };

  if (testUserId) {
    // Test: sørg for at admin har en række (og dermed et afmeldingslink), også uden at have sagt ja
    const db = createAdminClient();
    await db.from("email_prefs").upsert({ user_id: testUserId }, { onConflict: "user_id", ignoreDuplicates: true });
  }
  const list = await recipients(testUserId);
  const mails: BatchMail[] = list.map((r) => {
    const unsub = unsubscribeUrl(r.token);
    return {
      to: r.email,
      subject: testUserId ? "[TEST] Ugen på FiskoMan" : "Ugen på FiskoMan 🎣",
      html: renderDigest(content, r.firstName, unsub),
      text: renderText(content, unsub),
      unsubscribeUrl: unsub,
    };
  });
  const sent = await sendEmailBatch(mails);

  if (!testUserId && sent > 0) {
    const db = createAdminClient();
    await db
      .from("email_prefs")
      .update({ last_digest_at: new Date().toISOString() })
      .in("user_id", list.map((r) => r.userId));
  }
  return { sent, recipients: list.length };
}
