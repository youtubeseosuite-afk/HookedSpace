// src/app/i/[username]/route.ts
// Personligt invitationslink: fiskoman.dk/i/brugernavn
// OPDATERET (sender til forsiden med invitationen, så man kan kigge sig omkring som gæst først).
// Husker i en cookie (30 dage), hvem der inviterede, og sender den besøgende til forsiden (/?inviteret=brugernavn).
// Når profilen er oprettet, registreres invitationen i velkommen/actions.ts.

import { NextResponse, type NextRequest } from "next/server";

const REF_COOKIE = "fm_ref"; // Læses også i velkommen/actions.ts

export async function GET(request: NextRequest, { params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const clean = decodeURIComponent(username).trim().toLowerCase();

  const url = request.nextUrl.clone();
  url.pathname = "/";
  url.search = "";
  if (/^[a-z0-9_]{3,20}$/.test(clean)) url.searchParams.set("inviteret", clean);

  const res = NextResponse.redirect(url);
  if (/^[a-z0-9_]{3,20}$/.test(clean)) {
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
