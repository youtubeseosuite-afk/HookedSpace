// src/app/(app)/v/[slug]/fangst/route.ts
// NY FIL. "Del din fangst herfra": linket bag QR-skiltet ved søen og knappen på virksomhedssiden.
// Logget ind → nyt opslag med fangst og stedet valgt (/post/ny?hos=<adresse>).
// Gæst → Opret profil, og bagefter videre til samme opslag.

import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const clean = /^[a-z0-9-]{1,80}$/.test(slug) ? slug : "";
  const target = clean ? `/post/ny?hos=${clean}` : "/post/ny";

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();

  const url = request.nextUrl.clone();
  url.search = "";
  if (data?.claims) {
    url.pathname = "/post/ny";
    if (clean) url.searchParams.set("hos", clean);
  } else {
    url.pathname = "/login";
    url.searchParams.set("opret", "1");
    url.searchParams.set("next", target);
  }
  return NextResponse.redirect(url);
}
