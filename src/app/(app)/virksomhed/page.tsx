// src/app/(app)/virksomhed/page.tsx
// NY FIL. Kontrolpanel: oversigt over de virksomhedssider, du administrerer.
// Har du kun én, sendes du direkte til den. Har du ingen, vises en knap til at oprette en.

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Building2, ChevronRight, Plus } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { BUSINESS_STATUS_LABEL, businessImageUrl, businessTypeLabel, type BusinessStatus } from "@/lib/business-options";

export const metadata: Metadata = { title: "Mine virksomhedssider", robots: { index: false, follow: false } };

type Row = { id: string; name: string; type: string; status: BusinessStatus; logo_path: string | null; followers_count: number };

export default async function BusinessDashboardIndex() {
  const me = await requireProfile();
  const supabase = await createClient();
  const { data: memberRows } = await supabase.from("business_members").select("business_id").eq("user_id", me.id);
  const ids = (memberRows ?? []).map((r) => r.business_id as string);
  const { data } = ids.length
    ? await supabase
        .from("businesses")
        .select("id, name, type, status, logo_path, followers_count")
        .in("id", ids)
        .order("created_at", { ascending: true })
    : { data: [] };
  const rows = (data ?? []) as Row[];

  if (rows.length === 1) redirect(`/virksomhed/${rows[0].id}`);

  return (
    <main className="mx-auto max-w-xl space-y-4 px-4 py-6 sm:py-8">
      <h1 className="text-2xl font-bold text-deep-900">Mine virksomhedssider</h1>

      {rows.length === 0 ? (
        <div className="rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-mist-100">
          <Building2 className="mx-auto h-10 w-10 text-reed-500" aria-hidden />
          <p className="mt-3 font-semibold text-deep-900">Du har ingen virksomhedssider endnu</p>
          <p className="mt-1 text-sm text-deep-700">For put & take-søer, grejbutikker, foreninger og fiskeguider.</p>
          <Link
            href="/virksomhed/ny"
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-lure-400 px-4 py-2.5 text-sm font-bold text-deep-950 hover:bg-lure-500"
          >
            <Plus className="h-4 w-4" aria-hidden /> Opret virksomhedsside
          </Link>
        </div>
      ) : (
        <>
          <ul className="divide-y divide-mist-100 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-mist-100">
            {rows.map((b) => {
              const logo = businessImageUrl(b.logo_path);
              return (
                <li key={b.id}>
                  <Link href={`/virksomhed/${b.id}`} className="flex items-center gap-3 p-4 hover:bg-mist-50">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-deep-900 font-bold text-white">
                      {logo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={logo} alt="" className="h-full w-full object-cover" />
                      ) : (
                        b.name.charAt(0).toUpperCase()
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-deep-950">{b.name}</span>
                      <span className="block text-xs text-deep-700">
                        {businessTypeLabel(b.type)} · {BUSINESS_STATUS_LABEL[b.status]} · {b.followers_count} følgere
                      </span>
                    </span>
                    <ChevronRight className="h-5 w-5 text-deep-700" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
          <Link href="/virksomhed/ny" className="inline-flex items-center gap-1 text-sm font-medium text-deep-900 hover:underline">
            <Plus className="h-4 w-4" aria-hidden /> Opret endnu en virksomhedsside
          </Link>
        </>
      )}
    </main>
  );
}
