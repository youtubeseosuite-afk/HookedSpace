// src/app/erhverv/start/route.ts
// OPDATERET (cookien gælder kun 2 timer). Knappen "Opret virksomhedsside" på /erhverv.
// Husker i en cookie (2 timer), at brugeren er en virksomhed, så opsætningen (/velkommen) springer fiskeerfaring over
// og sender videre til ansøgningen. Logget ind: direkte til /virksomhed/ny. Ellers: Opret konto først.

import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();

  const url = request.nextUrl.clone();
  url.search = "";
  if (data?.claims) {
    url.pathname = "/virksomhed/ny";
  } else {
    url.pathname = "/login";
    url.searchParams.set("opret", "1");
    url.searchParams.set("next", "/virksomhed/ny");
  }

  const res = NextResponse.redirect(url);
  res.cookies.set("fm_flow", "erhverv", { maxAge: 60 * 60 * 2, httpOnly: true, sameSite: "lax", secure: true, path: "/" });
  return res;
}
