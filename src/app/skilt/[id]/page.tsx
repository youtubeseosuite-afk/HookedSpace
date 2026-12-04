// src/app/skilt/[id]/page.tsx
// NY FIL. QR-skilt til print (A4) for put & take-søer, guider og foreninger: "Fanget noget? Del din fangst på FiskoMan".
// QR-koden peger på fiskoman.dk/v/<adresse>/fangst, som åbner et nyt fangst-opslag med stedet valgt (eller Opret profil for gæster).
// Kun virksomhedens administratorer og site-admins kan se siden. Ligger uden for app-menuen, så printet er rent.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import QRCode from "qrcode";
import { getCurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { businessImageUrl } from "@/lib/business-options";
import { LogoBadge } from "@/components/logo";
import PrintButton from "./print-button";

export const metadata: Metadata = { title: "QR-skilt", robots: { index: false, follow: false } };

export default async function SignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { userId } = await getCurrentProfile();
  if (!userId) redirect(`/login?next=/skilt/${id}`);

  const supabase = await createClient();
  const [{ data: b }, { data: member }, { data: admin }] = await Promise.all([
    supabase.from("businesses").select("id, slug, name, type, logo_path, status").eq("id", id).maybeSingle(),
    supabase.from("business_members").select("business_id").eq("business_id", id).eq("user_id", userId).maybeSingle(),
    supabase.rpc("is_site_admin", { uid: userId }),
  ]);
  if (!b || (!member && admin !== true)) notFound();

  const url = `https://fiskoman.dk/v/${b.slug}/fangst`;
  const svg = await QRCode.toString(url, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#000000", light: "#ffffff" } });
  const logo = businessImageUrl(b.logo_path);

  return (
    <div className="min-h-dvh bg-mist-100 print:bg-white">
      <style>{`@page { size: A4; margin: 0; } @media print { .no-print { display: none !important; } }`}</style>

      <div className="no-print mx-auto flex max-w-[210mm] flex-wrap items-center justify-between gap-3 px-4 py-4">
        <Link href={`/virksomhed/${b.id}`} className="text-sm font-medium text-deep-800 hover:underline">
          ← Tilbage til kontrolpanelet
        </Link>
        <PrintButton />
        {b.status !== "approved" && (
          <p className="w-full rounded-lg bg-lure-400/30 px-3 py-2 text-sm text-deep-900">
            Siden er ikke godkendt endnu. QR-koden virker, når siden er godkendt.
          </p>
        )}
        <p className="w-full text-sm text-deep-700">
          Print på A4, gerne i farver, og sæt skiltet op ved indgangen, kiosken eller rensebordet. Laminer det, hvis det skal sidde ude.
        </p>
      </div>

      {/* Selve skiltet: A4 = 210 x 297 mm */}
      <main className="mx-auto flex h-[297mm] w-[210mm] flex-col items-center bg-white px-[18mm] py-[16mm] text-center text-deep-950 shadow-lg print:shadow-none">
        <div className="flex items-center gap-3">
          {logo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo} alt="" className="h-[18mm] w-[18mm] rounded-xl object-cover" />
          )}
          <p className="text-[9mm] font-bold leading-tight">{b.name}</p>
        </div>

        <h1 className="mt-[12mm] text-[17mm] font-extrabold leading-none tracking-tight">Fanget noget?</h1>
        <p className="mt-[5mm] max-w-[160mm] text-[6.5mm] leading-snug text-deep-800">
          Del din fangst på FiskoMan, og kom med på fangstvæggen og månedens topliste hos {b.name}.
        </p>

        <div className="mt-[10mm] rounded-[6mm] bg-white p-[6mm] ring-[1.5mm] ring-deep-900">
          <div className="h-[95mm] w-[95mm] [&_svg]:h-full [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
        </div>
        <p className="mt-[5mm] text-[6mm] font-semibold">Scan med telefonens kamera</p>
        <p className="mt-[1mm] text-[4.5mm] text-deep-700">fiskoman.dk/v/{b.slug}/fangst</p>

        <ol className="mt-[9mm] grid w-full grid-cols-3 gap-[5mm] text-[4.6mm] leading-snug">
          <li className="rounded-[4mm] bg-mist-100 p-[4mm]">
            <b className="block text-[7mm] text-deep-900">1</b> Scan koden
          </li>
          <li className="rounded-[4mm] bg-mist-100 p-[4mm]">
            <b className="block text-[7mm] text-deep-900">2</b> Tag et billede af fisken
          </li>
          <li className="rounded-[4mm] bg-mist-100 p-[4mm]">
            <b className="block text-[7mm] text-deep-900">3</b> Del den med art, vægt og længde
          </li>
        </ol>

        <div className="mt-auto flex items-center gap-3 rounded-[4mm] bg-deep-900 px-[6mm] py-[4mm] text-mist-50">
          <LogoBadge size="lg" />
          <span className="text-left">
            <b className="block text-[5.5mm]">FiskoMan</b>
            <span className="block text-[4mm] text-reed-300">Det sociale netværk for lystfiskere · gratis</span>
          </span>
        </div>
      </main>
    </div>
  );
}
