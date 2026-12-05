// src/app/admin/virksomheder/page.tsx
// NY FIL. Admin: virksomhedssider. Godkend eller afvis ansøgninger, og luk sider ved misbrug.
// Filtrér på status og søg på navn, by eller CVR. CVR-nummeret linker til CVR-registret.

import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, Search } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  BUSINESS_COLUMNS,
  BUSINESS_STATUS_LABEL,
  businessTypeLabel,
  websiteHref,
  websiteLabel,
  type Business,
} from "@/lib/business-options";
import { REGIONS } from "@/lib/regions";
import { dkDateTime } from "../format";
import BusinessActions from "./business-actions";

export const metadata: Metadata = { title: "Virksomheder" };

const STATUSES = [
  { key: "afventer", label: "Afventer", value: "pending" },
  { key: "godkendte", label: "Godkendte", value: "approved" },
  { key: "afviste", label: "Afviste", value: "rejected" },
  { key: "lukkede", label: "Lukkede", value: "suspended" },
  { key: "alle", label: "Alle", value: null },
] as const;

type Row = Business & { creator: { username: string | null; display_name: string | null } | null };

const STATUS_STYLE: Record<string, string> = {
  pending: "bg-lure-400/20 text-deep-900",
  approved: "bg-reed-300/40 text-deep-900",
  rejected: "bg-red-100 text-red-800",
  suspended: "bg-red-100 text-red-800",
};

export default async function AdminBusinessesPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const sp = await searchParams;
  const status = STATUSES.find((s) => s.key === sp.status) ?? STATUSES[0];
  const q = (sp.q ?? "").replace(/[%_,()*\\]/g, " ").trim().slice(0, 80);

  const db = createAdminClient();
  let query = db
    .from("businesses")
    .select(`${BUSINESS_COLUMNS}, creator:profiles!businesses_created_by_fkey ( username, display_name )`)
    .order("created_at", { ascending: false })
    .limit(100);
  if (status.value) query = query.eq("status", status.value);
  if (q) query = query.or(`name.ilike.%${q}%,city.ilike.%${q}%,cvr.ilike.%${q}%`);

  const [{ data }, { count: pendingCount }] = await Promise.all([
    query,
    db.from("businesses").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ]);
  const rows = (data ?? []) as unknown as Row[];

  const href = (patch: { status?: string; q?: string }) => {
    const p = new URLSearchParams();
    const s = patch.status ?? status.key;
    if (s !== "afventer") p.set("status", s);
    const qq = patch.q ?? q;
    if (qq) p.set("q", qq);
    const str = p.toString();
    return `/admin/virksomheder${str ? `?${str}` : ""}`;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold text-deep-950">Virksomheder</h1>
          <Link href="/admin/virksomheder/ny" className="rounded-lg bg-deep-900 px-3 py-1.5 text-sm font-bold text-mist-50 hover:bg-deep-800">
            + Opret virksomhed
          </Link>
        </div>
        <form action="/admin/virksomheder" className="flex items-center gap-2">
          {status.key !== "afventer" && <input type="hidden" name="status" value={status.key} />}
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-deep-700" aria-hidden />
            <input
              name="q"
              defaultValue={q}
              placeholder="Navn, by eller CVR"
              className="w-56 rounded-lg border border-mist-100 bg-white py-2 pl-8 pr-3 text-sm outline-none focus:border-deep-700"
            />
          </div>
        </form>
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <Link
            key={s.key}
            href={href({ status: s.key })}
            className={`rounded-full px-3 py-1.5 text-sm font-medium ${
              s.key === status.key ? "bg-deep-900 text-white" : "bg-white text-deep-800 ring-1 ring-mist-100 hover:bg-mist-50"
            }`}
          >
            {s.label}
            {s.key === "afventer" && (pendingCount ?? 0) > 0 && (
              <span className="ml-1.5 rounded-full bg-red-600 px-1.5 py-0.5 text-xs text-white">{pendingCount}</span>
            )}
          </Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="rounded-2xl bg-white p-8 text-center text-sm text-deep-700 shadow-sm ring-1 ring-mist-100">
          Ingen virksomheder her.
        </p>
      ) : (
        <ul className="space-y-3">
          {rows.map((b) => {
            const region = REGIONS.find((r) => r.key === b.region)?.label;
            const creatorName = b.creator?.display_name ?? b.creator?.username ?? "Ukendt";
            return (
              <li key={b.id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-mist-100">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-bold text-deep-950">{b.name}</h2>
                      <span className="rounded bg-mist-100 px-2 py-0.5 text-xs text-deep-800">{businessTypeLabel(b.type)}</span>
                      <span className={`rounded px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[b.status]}`}>
                        {BUSINESS_STATUS_LABEL[b.status]}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-deep-700">
                      Ansøgt {dkDateTime(b.created_at)} af{" "}
                      {b.created_by ? (
                        <Link href={`/admin/medlemmer/${b.created_by}`} className="font-medium text-deep-950 hover:underline">
                          {creatorName}
                        </Link>
                      ) : (
                        creatorName
                      )}
                      {b.status === "approved" && (
                        <>
                          {" · "}
                          <Link href={`/v/${b.slug}`} className="inline-flex items-center gap-0.5 hover:underline">
                            Se siden <ExternalLink className="h-3 w-3" aria-hidden />
                          </Link>
                        </>
                      )}
                    </p>
                  </div>
                  <BusinessActions businessId={b.id} status={b.status} />
                </div>

                <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                  <div className="flex gap-2">
                    <dt className="w-24 shrink-0 text-deep-700">CVR</dt>
                    <dd className="text-deep-950">
                      {b.cvr ? (
                        <a
                          href={`https://datacvr.virk.dk/enhed/virksomhed/${b.cvr}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium underline-offset-2 hover:underline"
                        >
                          {b.cvr} <ExternalLink className="h-3 w-3" aria-hidden />
                        </a>
                      ) : (
                        "–"
                      )}
                    </dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="w-24 shrink-0 text-deep-700">Adresse</dt>
                    <dd className="text-deep-950">
                      {[b.address, [b.postal_code, b.city].filter(Boolean).join(" ")].filter(Boolean).join(", ") || "–"}
                      {region ? ` · ${region}` : ""}
                    </dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="w-24 shrink-0 text-deep-700">Telefon</dt>
                    <dd className="text-deep-950">{b.phone ?? "–"}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="w-24 shrink-0 text-deep-700">Mail</dt>
                    <dd className="truncate text-deep-950">{b.email ?? "–"}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="w-24 shrink-0 text-deep-700">Hjemmeside</dt>
                    <dd className="truncate text-deep-950">
                      {b.website ? (
                        <a href={websiteHref(b.website)!} target="_blank" rel="noopener noreferrer nofollow" className="hover:underline">
                          {websiteLabel(b.website)}
                        </a>
                      ) : (
                        "–"
                      )}
                    </dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="w-24 shrink-0 text-deep-700">Følgere</dt>
                    <dd className="text-deep-950">{b.followers_count}</dd>
                  </div>
                </dl>

                {b.description && <p className="mt-3 whitespace-pre-line text-sm text-deep-800">{b.description}</p>}
                {b.opening_hours && (
                  <p className="mt-2 whitespace-pre-line text-xs text-deep-700">
                    <span className="font-semibold">Åbningstider:</span> {b.opening_hours}
                  </p>
                )}
                {b.rejection_reason && (
                  <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">Afvist: {b.rejection_reason}</p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
