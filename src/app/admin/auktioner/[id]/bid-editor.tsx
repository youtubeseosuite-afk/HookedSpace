// src/app/admin/auktioner/[id]/bid-editor.tsx
// NY FIL. Admin: ret beløbet på et bud eller slet det. Pris, højestbydende og antal bud opdateres bagefter.

"use client";

import { useActionState } from "react";
import { Check, Loader2, Trash2 } from "lucide-react";
import { deleteBid, updateBid, type BidAdminState } from "../actions";

export default function BidEditor({ bidId, amount, disabled }: { bidId: number; amount: number; disabled: boolean }) {
  const [saveState, saveAction, saving] = useActionState<BidAdminState, FormData>(updateBid, {});
  const [delState, delAction, deleting] = useActionState<BidAdminState, FormData>(deleteBid, {});

  if (delState.ok) return <span className="text-xs font-semibold text-reed-500">Slettet</span>;

  const error = saveState.error ?? delState.error;

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-2">
        <form action={saveAction} className="flex items-center gap-1">
          <input type="hidden" name="bid_id" value={bidId} />
          <input
            name="amount"
            type="number"
            min={1}
            step={1}
            defaultValue={amount}
            disabled={disabled}
            className="w-24 rounded-lg px-2 py-1.5 text-right text-sm tabular-nums ring-1 ring-mist-100 focus:outline-none focus:ring-deep-700 disabled:bg-mist-50"
            aria-label="Beløb i kr."
          />
          <span className="text-xs text-deep-700">kr.</span>
          <button
            disabled={disabled || saving}
            className="flex items-center gap-1 rounded-lg bg-deep-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-deep-800 disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" aria-hidden />} Gem
          </button>
        </form>
        <form action={delAction}>
          <input type="hidden" name="bid_id" value={bidId} />
          <button
            disabled={disabled || deleting}
            onClick={(e) => {
              if (!confirm(`Slet buddet på ${amount.toLocaleString("da-DK")} kr.?`)) e.preventDefault();
            }}
            className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-700 ring-1 ring-red-200 hover:bg-red-50 disabled:opacity-50"
          >
            {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" aria-hidden />} Slet
          </button>
        </form>
      </div>
      {saveState.ok && !saving && <span className="text-xs font-semibold text-reed-500">Gemt – prisen er opdateret</span>}
      {error && <span className="text-xs text-red-700">{error}</span>}
    </div>
  );
}
