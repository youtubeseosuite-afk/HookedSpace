// src/app/glemt/page.tsx
// NY FIL. "Glemt adgangskode eller email?" Offentlig side, linket fra login.
// 1) Glemt adgangskode: link til ny adgangskode på mail. 2) Glemt email: skriv brugernavnet, så sender vi en mail til kontoens email.

import type { Metadata } from "next";
import Link from "next/link";
import { KeyRound, Mail } from "lucide-react";
import { LogoBadge } from "@/components/logo";
import { EmailHintForm, ResetPasswordForm } from "./forms";

export const metadata: Metadata = { title: "Glemt adgangskode eller email", robots: { index: false } };

export default function GlemtPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center bg-deep-900 px-4 py-10">
      <Link href="/" className="mb-8 flex items-center gap-3 text-mist-50">
        <LogoBadge size="lg" />
        <span className="text-2xl font-bold tracking-tight">FiskoMan</span>
      </Link>

      <div className="w-full max-w-sm space-y-4">
        <section className="rounded-2xl bg-white p-6 shadow-xl">
          <h1 className="flex items-center gap-2 text-lg font-bold text-deep-950">
            <KeyRound className="h-5 w-5 text-reed-500" aria-hidden />
            Glemt adgangskode?
          </h1>
          <p className="mb-4 mt-1 text-sm text-deep-700">Skriv din email, så sender vi et link, hvor du kan lave en ny.</p>
          <ResetPasswordForm />
        </section>

        <section className="rounded-2xl bg-white p-6 shadow-xl">
          <h2 className="flex items-center gap-2 text-lg font-bold text-deep-950">
            <Mail className="h-5 w-5 text-reed-500" aria-hidden />
            Glemt hvilken email du bruger?
          </h2>
          <p className="mb-4 mt-1 text-sm text-deep-700">
            Skriv dit brugernavn, så sender vi en mail til den email, din profil er oprettet med. Logger du ind med Google, får du også det at
            vide.
          </p>
          <EmailHintForm />
        </section>
      </div>

      <Link href="/login" className="mt-6 text-sm font-medium text-mist-50 underline-offset-4 hover:underline">
        ← Tilbage til log ind
      </Link>
    </main>
  );
}
