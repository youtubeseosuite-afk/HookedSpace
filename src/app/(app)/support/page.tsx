// src/app/(app)/support/page.tsx
// OPDATERET (kun medlemmer kan skrive). Supportsiden: kontaktformular øverst og FAQ nedenunder. Siden og FAQ er offentlige,
// men kontaktformularen vises kun for brugere, der er logget ind. Gæster ser i stedet en opfordring til at logge ind.

import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, LogIn, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getOptionalProfile } from "@/lib/auth";
import ContactForm from "./contact-form";
import Faq from "./faq";
import { SUPPORT_TOPICS } from "./topics";

export const metadata: Metadata = {
  title: "Support",
  description:
    "Få hjælp til FiskoMan: svar på de mest almindelige spørgsmål om opslag, grupper, Flex, GrejAuktionen og privatliv – eller skriv til os.",
  alternates: { canonical: "/support" },
};

export default async function SupportPage({ searchParams }: { searchParams: Promise<{ emne?: string }> }) {
  const { emne } = await searchParams;
  const me = await getOptionalProfile();
  let email = "";
  if (me) {
    const supabase = await createClient();
    const { data } = await supabase.auth.getClaims();
    email = (data?.claims?.email as string | undefined) ?? "";
  }
  const topic = SUPPORT_TOPICS.find((t) => t.key === emne)?.key ?? "";

  return (
    <main className="mx-auto max-w-2xl space-y-8 px-4 py-6 sm:py-8">
      <div>
        <h1 className="text-2xl font-bold text-deep-900">Support</h1>
        <p className="text-sm text-deep-700">
          {me ? "Find svar herunder, eller skriv til os. Vi læser alle beskeder." : "Find svar herunder. Log ind for at skrive til os."}
        </p>
      </div>

      <section id="kontakt" className="scroll-mt-20 space-y-3">
        <h2 className="text-lg font-semibold text-deep-950">Skriv til os</h2>
        {me ? (
          <ContactForm defaultName={me.display_name ?? ""} defaultEmail={email} defaultTopic={topic} />
        ) : (
          <div className="rounded-xl bg-white p-4 ring-1 ring-mist-100">
            <p className="text-sm text-deep-800">
              Du skal være logget ind for at skrive til support. Så kommer svaret direkte i dine beskeder.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link
                href={`/login?next=${encodeURIComponent(topic ? `/support?emne=${topic}#kontakt` : "/support#kontakt")}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-deep-900 px-4 py-2 text-sm font-semibold text-mist-50 hover:bg-deep-800"
              >
                <LogIn className="h-4 w-4" aria-hidden />
                Log ind
              </Link>
              <Link href="/login?opret=1" className="rounded-lg px-4 py-2 text-sm font-semibold text-deep-900 ring-1 ring-mist-100 hover:bg-mist-50">
                Opret profil
              </Link>
            </div>
          </div>
        )}
      </section>

      <section id="faq" className="scroll-mt-20 space-y-3">
        <h2 className="text-lg font-semibold text-deep-950">Ofte stillede spørgsmål</h2>
        <Faq />
      </section>

      <div className="flex flex-wrap gap-3 text-sm">
        <Link href="/regler" className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 font-medium text-deep-900 ring-1 ring-mist-100 hover:bg-mist-50">
          <BookOpen className="h-4 w-4" aria-hidden />
          Regler
        </Link>
        <Link href="/privatliv" className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 font-medium text-deep-900 ring-1 ring-mist-100 hover:bg-mist-50">
          <ShieldCheck className="h-4 w-4" aria-hidden />
          Privatlivspolitik
        </Link>
      </div>
    </main>
  );
}
