// src/app/admin/virksomheder/actions.ts
// NY FIL. Admin: godkend, afvis, luk eller genåbn en virksomhedsside.
// Ejerne får en notifikation (og push), når siden godkendes eller afvises.
// Mailen går til virksomhedens egen mail fra ansøgningen – eller til ejernes login-mail, hvis virksomheden ikke har en.

"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient, requireSiteAdmin } from "@/lib/supabase/admin";
import { businessApprovedEmail, businessRejectedEmail, sendEmail } from "@/lib/email";

export type BusinessAdminState = { ok?: string; error?: string };

const isId = (v: string) => /^[0-9a-f-]{36}$/i.test(v);

async function notifyOwners(
  business: { id: string; slug: string; name: string; email: string | null; rejection_reason: string | null },
  adminId: string,
  type: "business_approved" | "business_rejected"
) {
  const db = createAdminClient();
  const { data: owners } = await db.from("business_members").select("user_id").eq("business_id", business.id);
  const userIds = (owners ?? []).map((o) => o.user_id as string);

  // Notifikation i appen (og push) – ikke til admin selv
  const rows = userIds
    .filter((uid) => uid !== adminId)
    .map((uid) => ({ user_id: uid, actor_id: adminId, type, business_id: business.id }));
  if (rows.length) await db.from("notifications").insert(rows);

  // Mail: virksomhedens egen mail, ellers ejernes login-mail
  const mail =
    type === "business_approved"
      ? businessApprovedEmail(business.name, business.slug)
      : businessRejectedEmail(business.name, business.rejection_reason);

  let recipients: string[] = [];
  if (business.email) {
    recipients = [business.email.trim()];
  } else {
    const emails = await Promise.all(
      userIds.map(async (uid) => (await db.auth.admin.getUserById(uid)).data?.user?.email ?? null)
    );
    recipients = emails.filter((e): e is string => !!e);
  }
  await Promise.all([...new Set(recipients.map((e) => e.toLowerCase()))].map((to) => sendEmail({ to, ...mail })));
}

function revalidate(slug?: string | null) {
  revalidatePath("/admin/virksomheder");
  revalidatePath("/virksomhed/ny");
  if (slug) revalidatePath(`/v/${slug}`);
}

export async function approveBusiness(_prev: BusinessAdminState, formData: FormData): Promise<BusinessAdminState> {
  const admin = await requireSiteAdmin();
  const id = String(formData.get("business_id") ?? "");
  if (!isId(id)) return { error: "Virksomhed mangler." };

  const db = createAdminClient();
  const { data, error } = await db
    .from("businesses")
    .update({ status: "approved", approved_at: new Date().toISOString(), approved_by: admin.id, rejection_reason: null })
    .eq("id", id)
    .select("id, slug, name, email, rejection_reason")
    .maybeSingle();
  if (error || !data) return { error: "Kunne ikke godkende." };

  await notifyOwners(data, admin.id, "business_approved");
  revalidate(data.slug);
  return { ok: "Godkendt" };
}

export async function rejectBusiness(_prev: BusinessAdminState, formData: FormData): Promise<BusinessAdminState> {
  const admin = await requireSiteAdmin();
  const id = String(formData.get("business_id") ?? "");
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 500);
  if (!isId(id)) return { error: "Virksomhed mangler." };
  if (reason.length < 3) return { error: "Skriv en kort begrundelse til ansøgeren." };

  const db = createAdminClient();
  const { data, error } = await db
    .from("businesses")
    .update({ status: "rejected", rejection_reason: reason, approved_at: null, approved_by: null })
    .eq("id", id)
    .select("id, slug, name, email, rejection_reason")
    .maybeSingle();
  if (error || !data) return { error: "Kunne ikke afvise." };

  await notifyOwners(data, admin.id, "business_rejected");
  revalidate(data.slug);
  return { ok: "Afvist" };
}

// Luk en godkendt side (fx ved misbrug) eller åbn den igen
export async function setBusinessSuspended(_prev: BusinessAdminState, formData: FormData): Promise<BusinessAdminState> {
  await requireSiteAdmin();
  const id = String(formData.get("business_id") ?? "");
  const suspend = formData.get("suspend") === "1";
  if (!isId(id)) return { error: "Virksomhed mangler." };

  const db = createAdminClient();
  const { data, error } = await db
    .from("businesses")
    .update({ status: suspend ? "suspended" : "approved" })
    .eq("id", id)
    .select("slug")
    .maybeSingle();
  if (error || !data) return { error: "Kunne ikke gemme." };

  revalidate(data.slug);
  return { ok: suspend ? "Lukket" : "Åbnet igen" };
}
