// src/app/api/afmeld/route.ts
// NY FIL. "Afmeld med ét klik" fra Gmail/Outlook (List-Unsubscribe-Post). Mailprogrammet sender en POST med ?t=token.
// Almindelige besøgende bruger siden /afmeld i stedet.

import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const t = new URL(request.url).searchParams.get("t") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(t)) return NextResponse.json({ ok: false }, { status: 400 });
  const supabase = await createClient();
  const { data } = await supabase.rpc("unsubscribe_news", { p_token: t });
  return NextResponse.json({ ok: !!data });
}

// Åbner nogen linket i en browser, sendes de til siden med knappen
export async function GET(request: Request) {
  const url = new URL(request.url);
  return NextResponse.redirect(new URL(`/afmeld${url.search}`, url.origin));
}
