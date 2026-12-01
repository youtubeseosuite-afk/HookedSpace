// src/app/(app)/beskeder/ny/route.ts
// NY FIL. /beskeder/ny?til=brugernavn: starter (eller finder) samtalen med brugeren og åbner den.
// Følger I hinanden, er den åben med det samme. Ellers bliver den en beskedanmodning.

import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const username = (searchParams.get("til") ?? "").toLowerCase().trim();
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) return NextResponse.redirect(`${origin}/login?opret=1&next=${encodeURIComponent(`/u/${username}`)}`);

  const { data: other } = await supabase.from("profiles").select("id").eq("username", username).maybeSingle();
  if (!other) return NextResponse.redirect(`${origin}/beskeder`);

  const { data: id, error } = await supabase.rpc("start_conversation", { p_other: other.id });
  if (error || !id) {
    console.error("start_conversation", error?.message);
    return NextResponse.redirect(`${origin}/u/${username}?besked=fejl`);
  }
  return NextResponse.redirect(`${origin}/beskeder/${id}`);
}
