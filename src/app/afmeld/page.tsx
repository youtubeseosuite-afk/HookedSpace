// src/app/afmeld/page.tsx
// NY FIL. Afmeld nyhedsmails fra FiskoMan uden at logge ind (/afmeld?t=token fra mailen).
// Der skal trykkes på en knap, så programmer der automatisk åbner links i mails, ikke afmelder folk ved en fejl.

import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, MailX } from "lucide-react";
import { LogoBadge } from "@/components/logo";
import { unsubscribe } from "./actions";

export const metadata: Metadata = { title: "Afmeld nyhedsmails", robots: { index: false } };

export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ t?: string; ok?: string; fejl?: string }> }) {
  const { t, ok, fejl } = await searchParams;

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-deep-900 px-4 py-10">
      <LogoBadge size="xl" className="mb-6" />
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-xl">
        {ok ? (
          <>
            <CheckCircle2 className="mx-auto h-10 w-10 text-reed-500" aria-hidden />
            <h1 className="mt-3 text-lg font-bold text-deep-950">Du er afmeldt</h1>
            <p className="mt-1 text-sm text-deep-700">
              Du får ikke flere nyhedsmails fra FiskoMan. Mails om din konto, support og auktioner, du har budt på, kommer stadig.
            </p>
          </>
        ) : fejl || !t ? (
          <>
            <MailX className="mx-auto h-10 w-10 text-red-600" aria-hidden />
            <h1 className="mt-3 text-lg font-bold text-deep-950">Linket virker ikke</h1>
            <p className="mt-1 text-sm text-deep-700">
              Log ind og slå nyhedsmails fra under Indstillinger → Mails, eller skriv til os via supportsiden.
            </p>
            <Link href="/indstillinger" className="mt-4 inline-block text-sm font-semibold text-deep-900 underline">
              Gå til Indstillinger
            </Link>
          </>
        ) : (
          <form action={unsubscribe}>
            <input type="hidden" name="t" value={t} />
            <MailX className="mx-auto h-10 w-10 text-deep-700" aria-hidden />
            <h1 className="mt-3 text-lg font-bold text-deep-950">Afmeld nyhedsmails?</h1>
            <p className="mt-1 text-sm text-deep-700">Du får ikke flere nyhedsmails fra FiskoMan.</p>
            <button className="mt-5 w-full rounded-lg bg-deep-900 py-2.5 text-sm font-semibold text-white hover:bg-deep-800">
              Ja, afmeld mig
            </button>
          </form>
        )}
      </div>
      <Link href="/" className="mt-6 text-sm font-medium text-mist-50 underline-offset-4 hover:underline">
        Til FiskoMan
      </Link>
    </main>
  );
}
