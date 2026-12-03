// src/app/velkommen/privat/route.ts
// NY FIL. Linket "Ikke en virksomhed?" på velkomstsiden. Fjerner markeringen fra /erhverv (cookien fm_flow og flow på kontoen),
// så man får den almindelige opsætning for lystfiskere.

import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const meta = (data?.claims?.user_metadata ?? {}) as { flow?: string };
  if (meta.flow === "erhverv") await supabase.auth.updateUser({ data: { flow: null } });

  const url = request.nextUrl.clone();
  url.pathname = "/velkommen";
  url.search = "";
  const res = NextResponse.redirect(url);
  res.cookies.delete("fm_flow");
  return res;
}
