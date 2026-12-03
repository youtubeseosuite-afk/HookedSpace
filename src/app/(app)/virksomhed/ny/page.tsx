// src/app/(app)/virksomhed/ny/page.tsx
// NY FIL. "Opret virksomhedsside": ansøgningsformular + oversigt over dine egne ansøgninger og deres status.
// Efter afsendelse vises en kvittering (?sendt=1).

import type { Metadata } from "next";
import Link from "next/link";
import { Building2, CheckCircle2, Clock, XCircle } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { BUSINESS_STATUS_LABEL, businessTypeLabel, type BusinessStatus } from "@/lib/business-options";
import BusinessForm from "./business-form";

export const metadata: Metadata = {
  title: "Opret virksomhedsside",
  robots: { index: false, follow: false },
};

type Mine = {
  id: string;
  slug: string;
  name: string;
  type: string;
  status: BusinessStatus;
  rejection_reason: string | null;
};

const STATUS_ICON = {
  pending: <Clock className="h-4 w-4 text-lure-500" aria-hidden />,
  approved: <CheckCircle2 className="h-4 w-4 text-reed-500" aria-hidden />,
  rejected: <XCircle className="h-4 w-4 text-red-600" aria-hidden />,
  suspended: <XCircle className="h-4 w-4 text-red-600" aria-hidden />,
} as const;

export default async function NewBusinessPage({ searchParams }: { searchParams: Promise<{ sendt?: string }> }) {
  const me = await requireProfile();
  const { sendt } = await searchParams;
  const supabase = await createClient();

  const [{ data: memberRows }, { data: profileRow }] = await Promise.all([
    supabase.from("business_members").select("business_id").eq("user_id", me.id),
    supabase.from("profiles").select("region").eq("id", me.id).maybeSingle(),
  ]);
  const ids = (memberRows ?? []).map((r) => r.business_id as string);
  const { data: mineData } = ids.length
    ? await supabase.from("businesses").select("id, slug, name, type, status, rejection_reason").in("id", ids).order("created_at", { ascending: false })
    : { data: [] };
  const mine = (mineData ?? []) as Mine[];

  return (
    <main className="mx-auto max-w-xl space-y-4 px-4 py-6 sm:py-8">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-deep-900 text-lure-400">
          <Building2 className="h-5 w-5" aria-hidden />
        </span>
        <div>
          <h1 className="text-2xl font-bold text-deep-900">Opret virksomhedsside</h1>
          <p className="text-sm text-deep-700">
            For put & take-søer, grejbutikker, foreninger og fiskeguider. Gratis – og I når lystfiskerne i jeres område.
          </p>
        </div>
      </div>

      {sendt === "1" && (
        <div className="rounded-2xl bg-reed-300/30 p-4 text-sm text-deep-900 ring-1 ring-reed-300">
          <p className="font-semibold">Tak – ansøgningen er sendt.</p>
          <p className="mt-1">Vi kigger på den hurtigst muligt. Du får en notifikation, når siden er godkendt.</p>
        </div>
      )}

      {mine.length > 0 && (
        <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-mist-100">
          <h2 className="mb-2 font-semibold text-deep-900">Dine virksomhedssider</h2>
          <ul className="divide-y divide-mist-100">
            {mine.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <div className="min-w-0">
                  {b.status === "approved" ? (
                    <Link href={`/v/${b.slug}`} className="font-semibold text-deep-950 hover:underline">
                      {b.name}
                    </Link>
                  ) : (
                    <span className="font-semibold text-deep-950">{b.name}</span>
                  )}
                  <span className="ml-2 text-xs text-deep-700">{businessTypeLabel(b.type)}</span>
                  {b.status === "rejected" && b.rejection_reason && (
                    <p className="mt-0.5 text-xs text-red-700">Begrundelse: {b.rejection_reason}</p>
                  )}
                </div>
                <span className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-deep-800">
                  {STATUS_ICON[b.status]}
                  {BUSINESS_STATUS_LABEL[b.status]}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {sendt !== "1" && (
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-mist-100 sm:p-6">
          <BusinessForm defaultCity={me.city} defaultRegion={(profileRow?.region as string | null) ?? null} />
        </section>
      )}
    </main>
  );
}
