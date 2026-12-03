// src/app/admin/virksomheder/business-actions.tsx
// NY FIL. Knapper i admin: Godkend, Afvis (med begrundelse), Luk side og Åbn igen.

"use client";

import { useActionState, useState } from "react";
import { Check, Loader2, Lock, Unlock, X } from "lucide-react";
import { approveBusiness, rejectBusiness, setBusinessSuspended, type BusinessAdminState } from "./actions";
import type { BusinessStatus } from "@/lib/business-options";

export default function BusinessActions({ businessId, status }: { businessId: string; status: BusinessStatus }) {
  const [approveState, approve, approving] = useActionState<BusinessAdminState, FormData>(approveBusiness, {});
  const [rejectState, reject, rejecting] = useActionState<BusinessAdminState, FormData>(rejectBusiness, {});
  const [suspendState, suspend, suspending] = useActionState<BusinessAdminState, FormData>(setBusinessSuspended, {});
  const [showReject, setShowReject] = useState(false);

  const done = approveState.ok ?? rejectState.ok ?? suspendState.ok;
  const error = approveState.error ?? rejectState.error ?? suspendState.error;
  if (done) return <p className="text-sm font-semibold text-reed-500">{done}</p>;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {(status === "pending" || status === "rejected") && (
          <form action={approve}>
            <input type="hidden" name="business_id" value={businessId} />
            <button
              disabled={approving}
              className="flex items-center gap-1.5 rounded-lg bg-reed-500 px-3 py-2 text-sm font-semibold text-white hover:bg-reed-500/90 disabled:opacity-60"
            >
              {approving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" aria-hidden />} Godkend
            </button>
          </form>
        )}
        {status === "pending" && !showReject && (
          <button
            type="button"
            onClick={() => setShowReject(true)}
            className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-red-700 ring-1 ring-red-200 hover:bg-red-50"
          >
            <X className="h-4 w-4" aria-hidden /> Afvis
          </button>
        )}
        {(status === "approved" || status === "suspended") && (
          <form action={suspend}>
            <input type="hidden" name="business_id" value={businessId} />
            <input type="hidden" name="suspend" value={status === "approved" ? "1" : "0"} />
            <button
              disabled={suspending}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold ring-1 disabled:opacity-60 ${
                status === "approved" ? "text-red-700 ring-red-200 hover:bg-red-50" : "text-deep-900 ring-mist-100 hover:bg-mist-50"
              }`}
            >
              {suspending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : status === "approved" ? (
                <Lock className="h-4 w-4" aria-hidden />
              ) : (
                <Unlock className="h-4 w-4" aria-hidden />
              )}
              {status === "approved" ? "Luk siden" : "Åbn igen"}
            </button>
          </form>
        )}
      </div>

      {showReject && (
        <form action={reject} className="space-y-2">
          <input type="hidden" name="business_id" value={businessId} />
          <textarea
            name="reason"
            rows={2}
            maxLength={500}
            required
            placeholder="Begrundelse til ansøgeren, fx: CVR-nummeret passer ikke med navnet."
            className="w-full rounded-lg border border-mist-100 bg-mist-50 px-3 py-2 text-sm outline-none focus:border-deep-700 focus:bg-white"
          />
          <div className="flex gap-2">
            <button
              disabled={rejecting}
              className="flex items-center gap-1.5 rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-60"
            >
              {rejecting ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" aria-hidden />} Afvis ansøgning
            </button>
            <button type="button" onClick={() => setShowReject(false)} className="rounded-lg px-3 py-2 text-sm text-deep-700 hover:bg-mist-50">
              Fortryd
            </button>
          </div>
        </form>
      )}

      {error && <p className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
