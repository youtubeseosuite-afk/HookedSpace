// src/app/admin/auktioner/[id]/page.tsx
// NY FIL. Admin: én auktion med alle bud (rigtige navne). Ret beløbet på et bud eller slet det –
// auktionens pris, højestbydende og antal bud regnes forfra bagefter. Kun på aktive auktioner.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ExternalLink } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/admin";
import { dkDateTime } from "../../format";
import BidEditor from "./bid-editor";

export const metadata: Metadata = { title: "Bud på auktion" };

type Bid = {
  id: number;
  amount: number;
  created_at: string;
  bidder_id: string | null;
  bidder: { username: string | null; display_name: string | null } | null;
};

export default async function AdminAuctionBidsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const db = createAdminClient();
  const [{ data: a }, { data: bidsData }] = await Promise.all([
    db
      .from("auctions")
      .select("id, title, status, start_price, current_price, final_price, bid_count, high_bidder_id, ends_at")
      .eq("id", id)
      .maybeSingle(),
    db
      .from("auction_bids")
      .select("id, amount, created_at, bidder_id, bidder:profiles!auction_bids_bidder_id_fkey ( username, display_name )")
      .eq("auction_id", id)
      .order("amount", { ascending: false })
      .order("created_at", { ascending: true }),
  ]);
  if (!a) notFound();

  const bids = (bidsData ?? []) as unknown as Bid[];
  const active = a.status === "active";
  const topAmount = bids[0]?.amount ?? null;
  const mismatch = active && (a.current_price !== topAmount || a.bid_count !== bids.length);

  return (
    <div className="space-y-4">
      <Link href="/admin/auktioner" className="inline-flex items-center gap-1 text-sm text-deep-700 hover:text-deep-950">
        <ChevronLeft className="h-4 w-4" aria-hidden /> Alle auktioner
      </Link>

      <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-mist-100">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h1 className="text-lg font-bold text-deep-950">{a.title}</h1>
          <Link href={`/auktioner/${a.id}`} className="flex items-center gap-1 text-sm text-deep-700 hover:underline">
            Se auktionen <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-4">
          <dt className="text-deep-700">Status</dt>
          <dd className="font-semibold text-deep-950">{active ? "Aktiv" : a.status === "sold" ? "Solgt" : "Uden bud"}</dd>
          <dt className="text-deep-700">Pris</dt>
          <dd className="font-semibold tabular-nums text-deep-950">
            {(a.status === "sold" ? a.final_price : (a.current_price ?? a.start_price))?.toLocaleString("da-DK")} kr.
          </dd>
          <dt className="text-deep-700">Antal bud</dt>
          <dd className="font-semibold tabular-nums text-deep-950">{a.bid_count}</dd>
          <dt className="text-deep-700">Slutter</dt>
          <dd className="text-deep-950">{dkDateTime(a.ends_at)}</dd>
        </dl>
        {mismatch && (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
            Prisen eller antal bud passer ikke med buddene nedenfor. Tryk Gem på det højeste bud for at rette det.
          </p>
        )}
        {!active && (
          <p className="mt-3 rounded-lg bg-mist-50 px-3 py-2 text-sm text-deep-700">
            Auktionen er slut. Bud kan kun rettes på aktive auktioner.
          </p>
        )}
      </section>

      <section className="rounded-2xl bg-white shadow-sm ring-1 ring-mist-100">
        <h2 className="border-b border-mist-100 px-4 py-3 font-semibold text-deep-900">Bud ({bids.length})</h2>
        {bids.length === 0 ? (
          <p className="px-4 py-6 text-sm text-deep-700">Ingen bud.</p>
        ) : (
          <ul className="divide-y divide-mist-100">
            {bids.map((b, i) => {
              const name = b.bidder ? (b.bidder.display_name ?? b.bidder.username ?? "Ukendt") : "Slettet bruger";
              return (
                <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                  <div>
                    <div className="flex items-center gap-2">
                      {b.bidder_id ? (
                        <Link href={`/admin/medlemmer/${b.bidder_id}`} className="font-semibold text-deep-950 hover:underline">
                          {name}
                        </Link>
                      ) : (
                        <span className="font-semibold text-deep-950">{name}</span>
                      )}
                      {i === 0 && <span className="rounded bg-reed-300/40 px-1.5 py-0.5 text-xs text-deep-900">Højest</span>}
                    </div>
                    <div className="text-xs text-deep-700">{dkDateTime(b.created_at)}</div>
                  </div>
                  <BidEditor bidId={b.id} amount={b.amount} disabled={!active} />
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
