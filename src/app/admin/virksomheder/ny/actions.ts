// src/app/admin/virksomheder/ny/actions.ts
// NY FIL. Admin opretter en virksomhedsside direkte: den bliver godkendt med det samme.
// Valgfrit: admin bliver ejer, så logo, forside og tekster kan rettes på siden bagefter.

"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createAdminClient, requireSiteAdmin } from "@/lib/supabase/admin";
import { BUSINESS_TYPE_KEYS } from "@/lib/business-options";
import { REGIONS } from "@/lib/regions";

const clean = (v: FormDataEntryValue | null, max: number) => {
  const s = String(v ?? "").trim();
  return s ? s.slice(0, max) : null;
};

export async function createBusinessAsAdmin(fd: FormData) {
  const me = await requireSiteAdmin();

  const data = {
    name: clean(fd.get("name"), 80),
    type: clean(fd.get("type"), 20),
    cvr: clean(fd.get("cvr"), 11)?.replace(/\D/g, "") || null,
    description: clean(fd.get("description"), 3000),
    address: clean(fd.get("address"), 120),
    postal_code: clean(fd.get("postal_code"), 10),
    city: clean(fd.get("city"), 60),
    region: clean(fd.get("region"), 40),
    phone: clean(fd.get("phone"), 30),
    email: clean(fd.get("email"), 120),
    website: clean(fd.get("website"), 200),
    opening_hours: clean(fd.get("opening_hours"), 500),
  };

  const fail = (msg: string) => redirect(`/admin/virksomheder/ny?fejl=${encodeURIComponent(msg)}`);
  if (!data.name || data.name.length < 2) fail("Skriv et navn.");
  if (!data.type || !BUSINESS_TYPE_KEYS.includes(data.type)) fail("Vælg en type.");
  if (!data.city) fail("Skriv byen.");
  if (data.region && !REGIONS.some((r) => r.key === data.region)) data.region = null;
  if (data.cvr && !/^\d{8}$/.test(data.cvr)) fail("CVR skal være 8 cifre (eller tomt).");

  const db = createAdminClient();
  const { data: created, error } = await db.from("businesses").insert(data).select("id, slug").single();
  if (error || !created) fail(`Kunne ikke oprette: ${error?.message ?? "ukendt fejl"}`);

  // Godkend med det samme (insert-triggeren sætter altid status til afventer)
  await db
    .from("businesses")
    .update({ status: "approved", approved_at: new Date().toISOString(), approved_by: me.id })
    .eq("id", created!.id);

  if (fd.get("owner") === "on") {
    await db.from("business_members").insert({ business_id: created!.id, user_id: me.id, role: "owner" });
  }

  revalidatePath("/virksomheder");
  revalidatePath("/admin/virksomheder");
  redirect(`/v/${created!.slug}`);
}
