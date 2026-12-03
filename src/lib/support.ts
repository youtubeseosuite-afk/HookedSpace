// src/lib/support.ts
// NY FIL. Supportkontoen @fiskomansupport og samtaler med den. Kun til brug på serveren med admin-klienten.

import type { SupabaseClient } from "@supabase/supabase-js";

export const SUPPORT_USERNAME = "fiskomansupport";

export async function getSupportAccountId(db: SupabaseClient): Promise<string | null> {
  const { data } = await db.from("profiles").select("id").eq("username", SUPPORT_USERNAME).maybeSingle();
  return (data?.id as string | undefined) ?? null;
}

// Find eller opret samtalen mellem en bruger og supportkontoen. Samtalen er altid åben (se supabase/031_support_tickets.sql).
export async function ensureSupportConversation(db: SupabaseClient, supportId: string, userId: string): Promise<string | null> {
  const a = supportId < userId ? supportId : userId;
  const b = supportId < userId ? userId : supportId;
  const { data: existing } = await db.from("conversations").select("id, status").eq("user_a", a).eq("user_b", b).maybeSingle();
  if (existing) {
    if (existing.status !== "active") await db.from("conversations").update({ status: "active", requested_by: null }).eq("id", existing.id);
    return existing.id as string;
  }
  const { data, error } = await db.from("conversations").insert({ user_a: a, user_b: b, status: "active" }).select("id").single();
  if (error) return null;
  return data.id as string;
}
