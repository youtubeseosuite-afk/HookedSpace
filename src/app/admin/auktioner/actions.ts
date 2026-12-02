// src/app/admin/auktioner/actions.ts
// OPDATERET (ret eller slet et bud – pris, højestbydende og antal bud regnes forfra).
// Admin: slet en auktion fra GrejAuktionen (med billeder). Bruges både fra auktionsoversigten og rapporterne.

"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient, requireSiteAdmin } from "@/lib/supabase/admin";
import { removeAuction } from "@/lib/auction-admin";

export type AuctionAdminState = { ok?: string; error?: string };

export async function deleteAuction(_prev: AuctionAdminState, formData: FormData): Promise<AuctionAdminState> {
  const admin = await requireSiteAdmin();
  const auctionId = String(formData.get("auction_id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(auctionId)) return { error: "Auktion mangler." };

  const err = await removeAuction(auctionId);
  if (err) return { error: err };

  // Luk åbne rapporter om auktionen
  const db = createAdminClient();
  await db
    .from("reports")
    .update({ status: "resolved", resolution_note: "Auktionen er slettet", resolved_by: admin.id, resolved_at: new Date().toISOString() })
    .eq("target_type", "auction")
    .eq("target_id", auctionId)
    .eq("status", "open");

  revalidatePath("/admin/auktioner");
  revalidatePath("/admin/rapporter");
  revalidatePath("/auktioner");
  return { ok: "Auktionen er slettet." };
}

// ---------- Ret eller slet et bud ----------
// Efter ændringen regnes auktionens pris, højestbydende og antal bud forfra ud fra de bud, der er tilbage.
// Kun på aktive auktioner – solgte auktioner har allerede en endelig pris og en vinder.

export type BidAdminState = { ok?: string; error?: string };

async function recalcAuction(auctionId: string) {
  const db = createAdminClient();
  const { data: bids } = await db
    .from("auction_bids")
    .select("bidder_id, amount, created_at")
    .eq("auction_id", auctionId)
    .order("amount", { ascending: false })
    .order("created_at", { ascending: true });
  const top = bids?.[0];
  return db
    .from("auctions")
    .update({
      current_price: top ? top.amount : null,
      high_bidder_id: top ? top.bidder_id : null,
      bid_count: bids?.length ?? 0,
    })
    .eq("id", auctionId);
}

async function loadActiveBid(bidId: number) {
  const db = createAdminClient();
  const { data: bid } = await db.from("auction_bids").select("id, auction_id").eq("id", bidId).maybeSingle();
  if (!bid) return { error: "Buddet findes ikke." } as const;
  const { data: auction } = await db.from("auctions").select("id, status").eq("id", bid.auction_id).maybeSingle();
  if (!auction) return { error: "Auktionen findes ikke." } as const;
  if (auction.status !== "active") return { error: "Bud kan kun rettes på aktive auktioner." } as const;
  return { auctionId: bid.auction_id as string } as const;
}

function revalidateAuction(auctionId: string) {
  revalidatePath(`/admin/auktioner/${auctionId}`);
  revalidatePath("/admin/auktioner");
  revalidatePath(`/auktioner/${auctionId}`);
  revalidatePath("/auktioner");
}

export async function updateBid(_prev: BidAdminState, formData: FormData): Promise<BidAdminState> {
  await requireSiteAdmin();
  const bidId = Number(formData.get("bid_id"));
  const amount = Number(String(formData.get("amount") ?? "").replace(/\s/g, ""));
  if (!Number.isInteger(bidId) || bidId <= 0) return { error: "Bud mangler." };
  if (!Number.isInteger(amount) || amount < 1 || amount > 1_000_000) return { error: "Skriv et helt beløb i kr." };

  const found = await loadActiveBid(bidId);
  if ("error" in found) return { error: found.error };

  const db = createAdminClient();
  const { error } = await db.from("auction_bids").update({ amount }).eq("id", bidId);
  if (error) return { error: "Buddet kunne ikke gemmes." };
  const { error: recalcError } = await recalcAuction(found.auctionId);
  if (recalcError) return { error: "Buddet er gemt, men prisen kunne ikke opdateres." };

  revalidateAuction(found.auctionId);
  return { ok: "Gemt" };
}

export async function deleteBid(_prev: BidAdminState, formData: FormData): Promise<BidAdminState> {
  await requireSiteAdmin();
  const bidId = Number(formData.get("bid_id"));
  if (!Number.isInteger(bidId) || bidId <= 0) return { error: "Bud mangler." };

  const found = await loadActiveBid(bidId);
  if ("error" in found) return { error: found.error };

  const db = createAdminClient();
  const { error } = await db.from("auction_bids").delete().eq("id", bidId);
  if (error) return { error: "Buddet kunne ikke slettes." };
  const { error: recalcError } = await recalcAuction(found.auctionId);
  if (recalcError) return { error: "Buddet er slettet, men prisen kunne ikke opdateres." };

  revalidateAuction(found.auctionId);
  return { ok: "Slettet" };
}
