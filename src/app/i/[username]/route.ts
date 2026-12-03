// src/app/i/[username]/route.ts
// OPDATERET (?til=feed sender direkte til feedet som gæst, ?til=opret til Opret profil).
// Personligt invitationslink: fiskoman.dk/i/brugernavn
// Husker i en cookie (30 dage), hvem der inviterede, og sender den besøgende videre:
//   /i/brugernavn            → forsiden med "X har inviteret dig" (/?inviteret=brugernavn)
//   /i/brugernavn?til=feed   → feedet som gæst (fx fra nyhedsbreve og YouTube)
//   /i/brugernavn?til=opret  → Opret profil
// Når profilen er oprettet, registreres invitationen i velkommen/actions.ts.

import { NextResponse, type NextRequest } from "next/server";

const REF_COOKIE = "fm_ref"; // Læses også i velkommen/actions.ts

export async function GET(request: NextRequest, { params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const clean = decodeURIComponent(username).trim().toLowerCase();
  const valid = /^[a-z0-9_]{3,20}$/.test(clean);
  const til = request.nextUrl.searchParams.get("til");

  const url = request.nextUrl.clone();
  url.search = "";
  if (til === "feed") {
    url.pathname = "/feed";
  } else if (til === "opret") {
    url.pathname = "/login";
    url.searchParams.set("opret", "1");
  } else {
    url.pathname = "/";
    if (valid) url.searchParams.set("inviteret", clean);
  }

  const res = NextResponse.redirect(url);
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
