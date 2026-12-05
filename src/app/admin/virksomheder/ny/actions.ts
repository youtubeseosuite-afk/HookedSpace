// src/app/admin/virksomheder/ny/actions.ts
// NY FIL. Admin opretter en virksomhedsside direkte: den bliver godkendt med det samme.
// Valgfrit: et login til virksomheden (mail + adgangskode) som ejer, og/eller admin som medejer, så logo og billeder kan rettes.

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

  const ownerEmail = clean(fd.get("owner_email"), 120)?.toLowerCase() ?? null;
  const ownerPassword = String(fd.get("owner_password") ?? "");
  if (ownerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ownerEmail)) fail("Ejerens mail ser forkert ud.");

  const db = createAdminClient();

  // Login til virksomheden: find brugeren på mailen, ellers opret den med adgangskoden
  let ownerId: string | null = null;
  if (ownerEmail) {
    for (let page = 1; page <= 20 && !ownerId; page++) {
      const { data: list } = await db.auth.admin.listUsers({ page, perPage: 1000 });
      ownerId = list?.users.find((u) => u.email?.toLowerCase() === ownerEmail)?.id ?? null;
      if (!list || list.users.length < 1000) break;
    }
    if (!ownerId) {
      if (ownerPassword.length < 8) fail("Adgangskoden skal være mindst 8 tegn.");
      const { data: u, error: uErr } = await db.auth.admin.createUser({ email: ownerEmail, password: ownerPassword, email_confirm: true });
      if (uErr || !u.user) fail(`Login kunne ikke oprettes: ${uErr?.message ?? "ukendt fejl"}`);
      ownerId = u.user!.id;
    }
  }

  const { data: created, error } = await db.from("businesses").insert(data).select("id, slug").single();
  if (error || !created) fail(`Kunne ikke oprette: ${error?.message ?? "ukendt fejl"}`);

  // Godkend med det samme (insert-triggeren sætter altid status til afventer)
  await db
    .from("businesses")
    .update({ status: "approved", approved_at: new Date().toISOString(), approved_by: me.id })
    .eq("id", created!.id);

  const members = [
    ...(ownerId ? [{ business_id: created!.id, user_id: ownerId, role: "owner" }] : []),
    ...(fd.get("owner") === "on" && ownerId !== me.id ? [{ business_id: created!.id, user_id: me.id, role: ownerId ? "admin" : "owner" }] : []),
  ];
  if (members.length) {
    const { error: mErr } = await db.from("business_members").insert(members);
    if (mErr) fail(`Siden er oprettet, men ejeren kunne ikke tilknyttes: ${mErr.message}`);
  }

  revalidatePath("/virksomheder");
  revalidatePath("/admin/virksomheder");
  redirect(`/v/${created!.slug}`);
}
