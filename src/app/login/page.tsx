// src/app/login/page.tsx
// OPDATERET (link til at kigge sig omkring som gæst). Login-side. Læser ?next= og ?fejl= fra URL'en og viser login-formularen.

import type { Metadata } from "next";
import Link from "next/link";
import LoginForm from "./login-form";
import { LogoBadge } from "@/components/logo";

// Login-siden skal ikke i Google (den findes med mange ?next=… varianter, som Google så som dubletter)
export const metadata: Metadata = {
  title: "Log ind",
  robots: { index: false, follow: true },
  alternates: { canonical: "/login" },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; fejl?: string; opret?: string; detalje?: string }>;
}) {
  const { next, fejl, opret, detalje } = await searchParams;
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/feed";

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-deep-900 px-4 py-10">
      <Link href="/" className="mb-8 flex items-center gap-3 text-mist-50">
        <LogoBadge size="lg" />
        <span className="text-2xl font-bold tracking-tight">FiskoMan</span>
      </Link>

      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl sm:p-8">
        <LoginForm next={safeNext} callbackError={fejl === "login"}
          callbackDetail={fejl === "login" ? (detalje ?? "").slice(0, 200) : ""} confirmError={fejl === "bekraeft"} startInSignup={opret === "1"} />
      </div>

      <Link href="/feed" className="mt-6 text-sm font-medium text-mist-50 underline-offset-4 hover:underline">
        Kig dig omkring uden profil →
      </Link>

      <p className="mt-4 max-w-sm text-center text-sm text-reed-300">
        Det sociale netværk for lystfiskere.
      </p>
    </main>
  );
}
