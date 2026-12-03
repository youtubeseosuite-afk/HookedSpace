// src/app/auth/confirm/route.ts
// OPDATERET (glemt adgangskode sender til /nyt-adgangskode). Linket i bekræftelsesmailen (og "glemt adgangskode") lander her: ?token_hash=...&type=email
// Bekræfter mailen hos Supabase, logger brugeren ind og sender videre til /velkommen (eller ?next=).

import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

const TYPES: EmailOtpType[] = ["signup", "email", "recovery", "invite", "magiclink", "email_change"];

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const nextParam = searchParams.get("next") ?? (type === "recovery" ? "/nyt-adgangskode" : "/velkommen");
  // Kun interne stier
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/velkommen";

  if (tokenHash && type && TYPES.includes(type)) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(`${origin}${next}`);
    console.error("auth/confirm", error.message);
    if (error.message.toLowerCase().includes("banned")) return NextResponse.redirect(`${origin}/bortvist`);
  }

  return NextResponse.redirect(`${origin}/login?fejl=bekraeft`);
}
