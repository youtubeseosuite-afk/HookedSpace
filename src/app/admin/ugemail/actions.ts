// src/app/admin/ugemail/actions.ts
// NY FIL. Admin: send "Ugen på FiskoMan" som test til dig selv.

"use server";

import { requireSiteAdmin } from "@/lib/supabase/admin";
import { sendDigest } from "@/lib/digest";

export async function sendTestDigest(): Promise<{ msg: string }> {
  const admin = await requireSiteAdmin();
  const r = await sendDigest({ testUserId: admin.id });
  if ("skipped" in r && r.skipped) return { msg: `Ikke sendt: ${r.skipped}.` };
  return { msg: r.sent ? "Testmailen er sendt til din login-email." : "Testmailen kunne ikke sendes. Tjek RESEND_API_KEY." };
}
