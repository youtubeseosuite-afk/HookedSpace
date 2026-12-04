// src/app/i/[username]/route.ts
// OPDATERET (?til=/fiskeskole/... sender videre til en artikel, så medlemmer kan dele en artikel som invitation).
// Personligt invitationslink: fiskoman.dk/i/brugernavn
// Husker i en cookie (30 dage), hvem der inviterede, og sender den besøgende videre:
//   /i/brugernavn            → feedet med pop-up "X har inviteret dig" (/feed?inviteret=brugernavn)
//   /i/brugernavn?til=feed   → samme (bruges i nyhedsbreve og på YouTube)
//   /i/brugernavn?til=opret  → Opret profil
//   /i/brugernavn?til=/fiskeskole/kategori/artikel → artiklen (også for robotter, så delingen viser artiklens billede)
// Facebook, Messenger, WhatsApp m.fl. sendes til forsiden, så delingen viser invitationsbilledet (feedet har intet delingsbillede).
// Når profilen er oprettet, registreres invitationen i velkommen/actions.ts.

import { NextResponse, type NextRequest } from "next/server";

const REF_COOKIE = "fm_ref"; // Læses også i velkommen/actions.ts

// Robotter der henter delingsbilleder til links
const PREVIEW_BOTS = /facebookexternalhit|facebot|twitterbot|linkedinbot|slackbot|whatsapp|telegrambot|discordbot|skypeuripreview|pinterest|redditbot|applebot|googlebot|bingbot/i;

export async function GET(request: NextRequest, { params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const clean = decodeURIComponent(username).trim().toLowerCase();
  const valid = /^[a-z0-9_]{3,20}$/.test(clean);
  const til = request.nextUrl.searchParams.get("til");

  const url = request.nextUrl.clone();
  url.search = "";
  const bot = PREVIEW_BOTS.test(request.headers.get("user-agent") ?? "");
  const article = til && /^\/fiskeskole\/[a-z0-9-]{1,60}\/[a-z0-9-]{1,120}$/.test(til) ? til : null;
  if (article) {
    url.pathname = article;
  } else if (til === "opret" && !bot) {
    url.pathname = "/login";
    url.searchParams.set("opret", "1");
  } else {
    url.pathname = bot ? "/" : "/feed";
    url.searchParams.set("inviteret", valid ? clean : "");
    if (!valid && bot) url.search = "";
  }

  const res = NextResponse.redirect(url);
  // En invitation er til en lystfisker – glem et evt. tidligere besøg på /erhverv
  res.cookies.delete("fm_flow");
  if (valid) {
    res.cookies.set(REF_COOKIE, clean, {
      maxAge: 60 * 60 * 24 * 30,
      httpOnly: true,
      sameSite: "lax",
      secure: true,
      path: "/",
    });
  }
  return res;
}
