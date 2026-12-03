// src/app/velkommen/actions.ts
// OPDATERET (gemmer samtykke til nyhedsmails, hvis brugeren satte flueben). Server action der gemmer brugernavn, navn, by og erfaringsniveau og markerer profilen som færdig.
// Kom brugeren via /erhverv (cookien fm_flow=erhverv eller flow=erhverv på kontoen), springes erfaringsniveau over, og man sendes til /virksomhed/ny.

"use server";

import { NEWS_CONSENT_TEXT } from "@/lib/email-consent";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type OnboardingState = {
  error?: string;
  fieldErrors?: Partial<Record<"username" | "display_name" | "city" | "experience_level", string>>;
};

const LEVELS = ["begynder", "oevet", "erfaren", "ekspert"] as const;

export async function saveOnboarding(
  _prev: OnboardingState,
  formData: FormData
): Promise<OnboardingState> {
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const display_name = String(formData.get("display_name") ?? "").trim();
  const city = String(formData.get("city") ?? "").trim();
  const experience_level = String(formData.get("experience_level") ?? "");
  const cookieStore = await cookies();
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (!userId) redirect("/login");
  const meta = (claimsData?.claims?.user_metadata ?? {}) as { flow?: string };
  const business = cookieStore.get("fm_flow")?.value === "erhverv" || meta.flow === "erhverv";

  const fieldErrors: OnboardingState["fieldErrors"] = {};
  if (!/^[a-z0-9_]{3,20}$/.test(username)) {
    fieldErrors.username = "3–20 tegn. Kun små bogstaver a–z, tal og _.";
  }
  if (display_name.length < 2 || display_name.length > 50) {
    fieldErrors.display_name = "Skriv dit navn (2–50 tegn).";
  }
  if (city.length > 50) {
    fieldErrors.city = "Højst 50 tegn.";
  }
  if (!business && !LEVELS.includes(experience_level as (typeof LEVELS)[number])) {
    fieldErrors.experience_level = "Vælg dit erfaringsniveau.";
  }
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  const { error } = await supabase
    .from("profiles")
    .update({
      username,
      display_name,
      city: city || null,
      experience_level: LEVELS.includes(experience_level as (typeof LEVELS)[number]) ? experience_level : null,
      onboarded: true,
    })
    .eq("id", userId);

  if (error) {
    if (error.code === "23505") {
      return { fieldErrors: { username: "Brugernavnet er taget. Prøv et andet." } };
    }
    return { error: "Profilen kunne ikke gemmes. Prøv igen." };
  }

  // Sagde brugeren selv ja til nyhedsmails? (feltet er aldrig sat på forhånd)
  if (formData.get("news") === "1") {
    await supabase.rpc("set_news_consent", { p_on: true, p_source: "opret", p_text: NEWS_CONSENT_TEXT });
  }

  // Kom brugeren via et invitationslink? Så registreres det (cookien sættes af /i/[username])
  const ref = cookieStore.get("fm_ref")?.value;
  if (ref) {
    if (ref !== username) await supabase.rpc("claim_referral", { p_username: ref });
    cookieStore.delete("fm_ref");
  }

  if (business) {
    cookieStore.delete("fm_flow");
    redirect("/virksomhed/ny");
  }
  // Trin 2: forslag til fiskere at følge (den der inviterede står øverst)
  redirect(ref && ref !== username ? `/velkommen/foelg?ref=${encodeURIComponent(ref)}` : "/velkommen/foelg");
}
