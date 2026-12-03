// src/app/velkommen/foelg/page.tsx
// NY FIL. Trin 2 efter oprettelse: forslag til fiskere at følge, så feedet ikke er tomt første gang.
// Den, der inviterede dig (?ref=brugernavn), står øverst. "Spring over" eller "Videre til feedet" fører til /feed.

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getFollowSuggestions } from "@/lib/follow-suggestions";
import { LogoBadge } from "@/components/logo";
import FollowSuggestions from "@/components/follow-suggestions";

export const metadata: Metadata = { title: "Find fiskere at følge", robots: { index: false } };

export default async function FollowStepPage({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const me = await requireProfile();
  const { ref } = await searchParams;
  const supabase = await createClient();
  const suggestions = await getFollowSuggestions(supabase, me.id, {
    limit: 10,
    invitedBy: ref && /^[a-z0-9_]{3,20}$/.test(ref) ? ref : null,
  });
  if (!suggestions.length) redirect("/feed");

  return (
    <main className="flex min-h-dvh flex-col items-center bg-deep-900 px-4 py-10">
      <LogoBadge size="xl" className="mb-6" />
      <h1 className="text-center text-2xl font-bold text-mist-50 sm:text-3xl">Find fiskere at følge</h1>
      <p className="mt-2 max-w-sm text-center text-reed-300">
        Følg nogle fiskere, så du ser deres fangster og ture i dit feed. Du kan altid følge flere senere.
      </p>
      <div className="mt-8 w-full max-w-md rounded-2xl bg-white p-5 shadow-xl sm:p-6">
        <FollowSuggestions meId={me.id} suggestions={suggestions} variant="page" />
      </div>
    </main>
  );
}
