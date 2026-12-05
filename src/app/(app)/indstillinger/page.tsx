// src/app/(app)/indstillinger/page.tsx
// OPDATERET (samtykke til nyhedsmails). Indstillinger: rediger din profil (inkl. landsdel), notifikationer, blokerede brugere, log ud og slet konto.

import type { Metadata } from "next";
import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import SettingsForm from "./settings-form";
import DeleteAccount from "./delete-account";
import BlockedList, { type BlockedUser } from "./blocked-list";
import PushToggle from "./push-toggle";
import EmailToggle from "./email-toggle";
import NewsToggle from "./news-toggle";

export const metadata: Metadata = {
  title: "Indstillinger",
};

export default async function IndstillingerPage() {
  const me = await requireProfile();
  const supabase = await createClient();
  const [{ data }, { data: blockRows }, { data: prefs }] = await Promise.all([
    supabase.from("profiles").select("bio, region, email_auctions").eq("id", me.id).single(),
    supabase
      .from("blocks")
      .select("created_at, blocked:profiles!blocks_blocked_id_fkey ( id, username, display_name, avatar_url )")
      .eq("blocker_id", me.id)
      .order("created_at", { ascending: false }),
    supabase.from("email_prefs").select("news").eq("user_id", me.id).maybeSingle(),
  ]);

  const blocked: BlockedUser[] = ((blockRows ?? []) as unknown as {
    created_at: string;
    blocked: { id: string; username: string; display_name: string | null; avatar_url: string | null } | null;
  }[])
    .filter((r) => r.blocked)
    .map((r) => ({ ...r.blocked!, blocked_at: r.created_at }));

  return (
    <main className="mx-auto max-w-xl space-y-4 px-4 py-6 sm:py-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-deep-900">Indstillinger</h1>
        <Link href={`/u/${me.username}`} className="text-sm font-medium text-deep-700 hover:underline">
          Se min profil
        </Link>
      </div>

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-mist-100 sm:p-6">
        <h2 className="mb-5 font-semibold text-deep-900">Profil</h2>
        <SettingsForm
          profile={{
            id: me.id,
            username: me.username,
            display_name: me.display_name,
            city: me.city,
            region: data?.region ?? null,
            experience_level: me.experience_level,
            bio: data?.bio ?? null,
            avatar_url: me.avatar_url,
          }}
        />
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-mist-100 sm:p-6">
        <h2 className="mb-3 font-semibold text-deep-900">Push-notifikationer</h2>
        <PushToggle />
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-mist-100 sm:p-6">
        <h2 className="mb-1 font-semibold text-deep-900">Mails</h2>
        <p className="mb-4 text-sm text-deep-700">
          Mails om din konto og support får du altid. Herunder vælger du selv resten.
        </p>
        <div className="space-y-5">
          <EmailToggle userId={me.id} initial={(data as { email_auctions?: boolean } | null)?.email_auctions !== false} />
          <NewsToggle initial={!!prefs?.news} />
        </div>
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-mist-100 sm:p-6">
        <h2 className="mb-1 font-semibold text-deep-900">Blokerede brugere</h2>
        <p className="mb-3 text-sm text-deep-700">
          Dem du har blokeret, kan ikke se dine opslag og kommentarer, og du ser ikke deres. De får ikke besked.
        </p>
        <BlockedList users={blocked} />
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-mist-100 sm:p-6">
        <h2 className="mb-1 font-semibold text-deep-900">Support</h2>
        <p className="mb-3 text-sm text-deep-700">Spørgsmål, fejl eller forslag? Find svar eller skriv til os.</p>
        <Link href="/support" className="inline-block rounded-lg bg-mist-100 px-4 py-2 text-sm font-semibold text-deep-900 hover:bg-mist-50">
          Gå til support
        </Link>
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-mist-100 sm:p-6">
        <h2 className="mb-1 font-semibold text-deep-900">Har du en virksomhed?</h2>
        <p className="mb-3 text-sm text-deep-700">
          Put & take, fiskeguide, grejbutik eller forening: opret en gratis side på FiskoMan.
        </p>
        <Link href="/erhverv" className="inline-block rounded-lg bg-mist-100 px-4 py-2 text-sm font-semibold text-deep-900 hover:bg-mist-50">
          Læs om virksomhedssider
        </Link>
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-mist-100 sm:p-6">
        <h2 className="mb-3 font-semibold text-deep-900">Konto</h2>
        <form action="/auth/signout" method="post">
          <button type="submit" className="rounded-lg bg-mist-100 px-4 py-2 text-sm font-semibold text-deep-900 hover:bg-mist-50">
            Log ud
          </button>
        </form>
        <div className="mt-5 border-t border-mist-100 pt-5">
          <h3 className="mb-1 text-sm font-semibold text-deep-900">Slet konto</h3>
          <p className="mb-3 text-sm text-deep-700">
            Sletter din profil og alt, du har delt på FiskoMan.{" "}
            <Link href="/privatliv" className="underline">
              Læs mere
            </Link>
          </p>
          <DeleteAccount />
        </div>
      </section>
    </main>
  );
}
