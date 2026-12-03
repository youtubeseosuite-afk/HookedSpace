// src/app/velkommen/page.tsx
// OPDATERET (link til almindelig profil, hvis man er landet i virksomhedsudgaven ved en fejl). Velkomstside efter første login. Brugere med færdig profil sendes videre til feedet.

import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import OnboardingForm from "./onboarding-form";
import { LogoBadge } from "@/components/logo";

export const metadata: Metadata = {
  title: "Velkommen",
};

export default async function VelkommenPage() {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (!userId) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, onboarded")
    .eq("id", userId)
    .single();

  const meta = (claimsData?.claims?.user_metadata ?? {}) as { flow?: string };
  const business = (await cookies()).get("fm_flow")?.value === "erhverv" || meta.flow === "erhverv";
  if (profile?.onboarded) redirect(business ? "/virksomhed/ny" : "/feed");

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-deep-900 px-4 py-10">
      <LogoBadge size="xl" className="mb-6" />
      <h1 className="text-center text-2xl font-bold text-mist-50 sm:text-3xl">
        {business ? "Opret din virksomhedskonto" : "Velkommen til FiskoMan"}
      </h1>
      <p className="mt-2 max-w-sm text-center text-reed-300">
        {business
          ? "Først din egen konto – den bruger du til at styre virksomhedssiden. Bagefter udfylder du virksomhedens oplysninger."
          : "Fortæl lidt om dig selv, så andre lystfiskere kan finde dig."}
      </p>

      <div className="mt-8 w-full max-w-md rounded-2xl bg-white p-6 shadow-xl sm:p-8">
        <OnboardingForm defaultName={profile?.display_name ?? ""} business={business} />
      </div>
      {business && (
        <a href="/velkommen/privat" className="mt-5 text-sm text-reed-300 underline-offset-4 hover:text-mist-50 hover:underline">
          Ikke en virksomhed? Opret en almindelig profil
        </a>
      )}
    </main>
  );
}
