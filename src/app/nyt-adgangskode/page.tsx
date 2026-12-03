// src/app/nyt-adgangskode/page.tsx
// NY FIL. Hertil kommer man fra linket i "glemt adgangskode"-mailen (man er logget ind via linket). Kan også bruges, når man er logget ind.
// Uden login sendes man til /glemt for at få et nyt link.

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { LogoBadge } from "@/components/logo";
import PasswordForm from "./password-form";

export const metadata: Metadata = { title: "Ny adgangskode", robots: { index: false } };

export default async function NewPasswordPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/glemt");

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-deep-900 px-4 py-10">
      <Link href="/" className="mb-8 flex items-center gap-3 text-mist-50">
        <LogoBadge size="lg" />
        <span className="text-2xl font-bold tracking-tight">FiskoMan</span>
      </Link>
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl sm:p-8">
        <h1 className="text-lg font-bold text-deep-950">Vælg en ny adgangskode</h1>
        <p className="mb-4 mt-1 text-sm text-deep-700">
          {(data.claims.email as string | undefined) ? `For ${data.claims.email as string}.` : ""} Bagefter er du logget ind.
        </p>
        <PasswordForm />
      </div>
    </main>
  );
}
