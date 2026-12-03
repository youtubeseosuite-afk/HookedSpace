// src/app/afmeld/actions.ts
// NY FIL. Afmelder nyhedsmails ud fra det hemmelige link i mailen (virker uden login).

"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function unsubscribe(form: FormData) {
  const token = String(form.get("t") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(token)) redirect("/afmeld?fejl=1");
  const supabase = await createClient();
  const { data } = await supabase.rpc("unsubscribe_news", { p_token: token });
  redirect(data ? "/afmeld?ok=1" : "/afmeld?fejl=1");
}
