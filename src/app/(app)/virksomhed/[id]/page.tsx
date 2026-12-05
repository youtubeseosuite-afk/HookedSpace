// src/app/(app)/virksomhed/[id]/page.tsx
// OPDATERET (prisliste). Kontrolpanel for én virksomhedsside: status, link til den offentlige side, statistik og redigering
// af logo, cover og oplysninger. Kun virksomhedens administratorer kan åbne siden.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, PlusCircle, QrCode } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { BUSINESS_COLUMNS, BUSINESS_STATUS_LABEL, type Business } from "@/lib/business-options";
import EditForm from "./edit-form";
import BusinessStats from "./stats";
import Members, { type Member } from "./members";
import PriceList from "./price-list";
import { cleanPriceList } from "@/lib/business-prices";

export const metadata: Metadata = { title: "Kontrolpanel", robots: { index: false, follow: false } };

export default async function BusinessDashboard({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const me = await requireProfile();
  const supabase = await createClient();
  const [{ data: member }, { data }] = await Promise.all([
    supabase.from("business_members").select("role").eq("business_id", id).eq("user_id", me.id).maybeSingle(),
    supabase.from("businesses").select(BUSINESS_COLUMNS).eq("id", id).maybeSingle(),
  ]);
  if (!member || !data) notFound();
  const b = data as Business;

  // Prislisten hentes for sig, så siden virker, selv om SQL 039 ikke er kørt endnu
  const { data: priceRow } = await supabase.from("businesses").select("price_list").eq("id", id).maybeSingle();
  const prices = cleanPriceList((priceRow as { price_list?: unknown } | null)?.price_list);

  const { data: memberRows } = await supabase
    .from("business_members")
    .select("user_id, role, profile:profiles!business_members_user_id_fkey ( username, display_name, avatar_url )")
    .eq("business_id", id)
    .order("created_at");
  const members: Member[] = ((memberRows ?? []) as unknown as {
    user_id: string;
    role: "owner" | "admin";
    profile: { username: string | null; display_name: string | null; avatar_url: string | null } | null;
  }[])
    .filter((r) => r.profile?.username)
    .map((r) => ({ user_id: r.user_id, role: r.role, username: r.profile!.username!, display_name: r.profile!.display_name, avatar_url: r.profile!.avatar_url }))
    .sort((x, y) => (x.role === y.role ? 0 : x.role === "owner" ? -1 : 1));

  return (
    <main className="mx-auto max-w-2xl space-y-4 px-4 py-6 sm:py-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-lure-500">Kontrolpanel</p>
          <h1 className="text-2xl font-bold text-deep-900">{b.name}</h1>
          <p className="text-sm text-deep-700">
            Status: <span className="font-medium text-deep-950">{BUSINESS_STATUS_LABEL[b.status]}</span> · {b.followers_count}{" "}
            {b.followers_count === 1 ? "følger" : "følgere"}
          </p>
        </div>
        {b.status === "approved" && (
          <div className="flex gap-2">
            <Link
              href={`/post/ny?som=${b.id}`}
              className="flex items-center gap-1.5 rounded-lg bg-lure-400 px-3 py-2 text-sm font-bold text-deep-950 hover:bg-lure-500"
            >
              <PlusCircle className="h-4 w-4" aria-hidden /> Lav opslag
            </Link>
            <Link
              href={`/v/${b.slug}`}
              className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-sm font-semibold text-deep-900 ring-1 ring-mist-100 hover:bg-mist-50"
            >
              Se siden <ExternalLink className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>
        )}
      </div>

      {b.status === "pending" && (
        <p className="rounded-xl bg-lure-400/20 px-4 py-3 text-sm text-deep-900 ring-1 ring-lure-400/40">
          Siden afventer godkendelse. I kan godt tilføje logo, cover og oplysninger imens.
        </p>
      )}
      {b.status === "rejected" && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
          Ansøgningen blev afvist{b.rejection_reason ? `: ${b.rejection_reason}` : "."} Retter I oplysningerne og gemmer,
          bliver siden sendt til godkendelse igen.
        </p>
      )}

      {b.status === "approved" && <BusinessStats businessId={b.id} />}

      {["put_take", "guide", "forening"].includes(b.type) && (
        <section className="flex flex-col gap-3 rounded-2xl bg-deep-900 p-4 text-mist-50 sm:flex-row sm:items-center sm:p-5">
          <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-deep-800 text-lure-400 sm:flex">
            <QrCode className="h-6 w-6" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold">QR-skilt: &quot;Fanget noget?&quot;</h2>
            <p className="text-sm text-reed-300">
              Print skiltet og sæt det op ved søen. Fiskerne scanner koden og deler fangsten direkte på jeres fangstvæg.
            </p>
          </div>
          <Link
            href={`/skilt/${b.id}`}
            className="shrink-0 rounded-lg bg-lure-400 px-4 py-2.5 text-center text-sm font-bold text-deep-950 hover:bg-lure-500"
          >
            Lav QR-skilt
          </Link>
        </section>
      )}

      <PriceList businessId={b.id} type={b.type} initial={prices} />

      <Members businessId={b.id} meId={me.id} members={members} />

      <h2 className="pt-2 font-semibold text-deep-900">Rediger siden</h2>
      <EditForm business={b} />
    </main>
  );
}
