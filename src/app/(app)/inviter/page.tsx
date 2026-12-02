// src/app/(app)/inviter/page.tsx
// NY FIL. "Inviter venner": dit personlige invitationslink, hvor mange du har inviteret, og hvordan bonussen virker.
// Åbnes fra menuen og fra invitationskortet i feedet.

import type { Metadata } from "next";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import InviteCard from "@/components/invite-card";

export const metadata: Metadata = {
  title: "Inviter venner",
  robots: { index: false, follow: false },
};

const STEPS = [
  { title: "Del dit link", text: "Send det til dine fiskemakkere på Messenger, SMS eller i en Facebook-gruppe." },
  { title: "De opretter en profil", text: "De kan kigge sig omkring først. Vi husker, at det var dig, der inviterede, i 30 dage." },
  { title: "Du får 10 Flex", text: "Når din ven laver sit første opslag, får du 10 Flex og en notifikation." },
];

export default async function InviterPage() {
  const me = await requireProfile();
  const supabase = await createClient();
  const { data: refs } = await supabase.from("referrals").select("rewarded_at");
  const invited = refs?.length ?? 0;
  const rewarded = (refs ?? []).filter((r) => r.rewarded_at).length;

  return (
    <main className="mx-auto max-w-xl space-y-4 px-4 py-6 sm:py-8">
      <div>
        <h1 className="text-2xl font-bold text-deep-900">Inviter venner</h1>
        <p className="text-sm text-deep-700">FiskoMan bliver bedre, jo flere af dine fiskevenner der er med.</p>
      </div>

      <InviteCard username={me.username} invited={invited} rewarded={rewarded} />

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-mist-100 sm:p-6">
        <h2 className="mb-4 font-semibold text-deep-900">Sådan virker det</h2>
        <ol className="space-y-4">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-deep-900 text-xs font-bold text-white">
                {i + 1}
              </span>
              <span>
                <span className="block text-sm font-semibold text-deep-900">{s.title}</span>
                <span className="block text-sm text-deep-700">{s.text}</span>
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-xs text-deep-700">Du kan højst få bonus for 10 invitationer pr. 30 dage.</p>
      </section>
    </main>
  );
}
