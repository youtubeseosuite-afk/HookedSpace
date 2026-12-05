// src/app/(app)/fiskeskole/[kategori]/[slug]/join-cta.tsx
// NY. Opfordring til gæster om at oprette en profil. Vises kun for gæster, én gang midt i artiklen og én gang efter den.
// Artiklen er altid læselig for alle (også Google): boksen står ved siden af teksten og skjuler ikke noget.
// data-nosnippet: Google bruger ikke boksens tekst i søgeresultatet.
// Knapperne sender gæsten tilbage til artiklen efter login/oprettelse (?next=).
// Kom gæsten via et invitationslink (/i/brugernavn?til=artiklen), står det øverst i boksene, hvem der har inviteret.

import Link from "next/link";
import { Camera, Trophy, Users, ShieldCheck } from "lucide-react";

export type Inviter = { name: string; avatar_url: string | null };

function InvitedBy({ inviter }: { inviter?: Inviter | null }) {
  if (!inviter) return null;
  return (
    <p className="mb-3 flex items-center gap-2 text-[15px] text-mist-50">
      {inviter.avatar_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={inviter.avatar_url} alt="" className="h-7 w-7 rounded-full object-cover" referrerPolicy="no-referrer" />
      ) : (
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-reed-500 text-sm font-semibold text-white">
          {inviter.name.charAt(0).toUpperCase()}
        </span>
      )}
      <span>
        <b>{inviter.name}</b> har inviteret dig til FiskoMan
      </span>
    </p>
  );
}

const MID_HEADLINE: Record<string, string> = {
  havoerredfiskeri: "Fisker du efter havørred?",
  geddefiskeri: "Fisker du efter gedde?",
  "put-and-take": "Skal du i put and take?",
  havfiskeri: "Fisker du i saltvand?",
  fluefiskeri: "Fisker du med flue?",
  fiskegrej: "Vil du se, hvad andre fanger med?",
  fiskerejser: "Skal du på fisketur i udlandet?",
};

function links(path: string) {
  const next = encodeURIComponent(path);
  return { signup: `/login?opret=1&next=${next}`, login: `/login?next=${next}` };
}

export function JoinCtaMid({ category, path, inviter }: { category: string; path: string; inviter?: Inviter | null }) {
  const { signup, login } = links(path);
  const grej = category === "fiskegrej";
  return (
    <aside data-nosnippet="" aria-label="Bliv medlem af FiskoMan" className="my-8 rounded-2xl bg-deep-900 p-5 text-mist-50 sm:p-6">
      <InvitedBy inviter={inviter} />
      <p className="text-xl font-bold leading-snug">{MID_HEADLINE[category] ?? "Er du også bidt af lystfiskeri?"}</p>
      <p className="mt-2 text-[17px] leading-relaxed text-reed-300">
        {grej
          ? "På FiskoMan viser lystfiskere fra hele Danmark deres fangster og fortæller, hvad de fangede dem på. Opret en gratis profil, og spørg andre, før du køber."
          : "På FiskoMan deler lystfiskere fra hele Danmark deres fangster, ture og erfaringer. Opret en gratis profil, og se hvad der bliver fanget lige nu."}
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <Link href={signup} className="rounded-lg bg-lure-400 px-5 py-2.5 text-center text-base font-bold text-deep-950 hover:bg-lure-500">
          Opret gratis profil
        </Link>
        <Link href={login} className="rounded-lg px-4 py-2.5 text-center text-base font-semibold text-mist-50 ring-1 ring-deep-700 hover:bg-deep-800">
          Log ind
        </Link>
      </div>
    </aside>
  );
}

const PERKS = [
  { icon: Camera, text: "Del dine fangster og ture med andre lystfiskere" },
  { icon: Trophy, text: "Byg din trofævæg med art, vægt og længde" },
  { icon: Users, text: "Følg lystfiskere fra din egen by eller hele landet" },
  { icon: ShieldCheck, text: "Dine pladser er dine: vi fjerner GPS-data fra billeder" },
];

export function JoinCtaEnd({ path, inviter }: { path: string; inviter?: Inviter | null }) {
  const { signup, login } = links(path);
  return (
    <aside data-nosnippet="" aria-label="Bliv medlem af FiskoMan" className="mt-8 rounded-2xl bg-deep-900 p-5 text-mist-50 sm:p-6">
      <InvitedBy inviter={inviter} />
      <p className="text-2xl font-bold leading-tight">Bliv en del af FiskoMan</p>
      <p className="mt-1 text-[17px] text-reed-300">Det sociale netværk for lystfiskere. Det er gratis.</p>
      <ul className="mt-4 space-y-2.5">
        {PERKS.map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-start gap-3 text-[16px]">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-deep-800 text-lure-400">
              <Icon className="h-4 w-4" aria-hidden />
            </span>
            {text}
          </li>
        ))}
      </ul>
      <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center">
        <Link href={signup} className="rounded-lg bg-lure-400 px-5 py-3 text-center text-base font-bold text-deep-950 hover:bg-lure-500">
          Opret gratis profil
        </Link>
        <Link href={login} className="rounded-lg px-4 py-3 text-center text-base font-semibold text-mist-50 ring-1 ring-deep-700 hover:bg-deep-800">
          Jeg har allerede en profil
        </Link>
      </div>
    </aside>
  );
}
