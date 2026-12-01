// src/app/admin/rapporter/report-actions.tsx
// OPDATERET (Løst, Afvis og Åbn igen sender selv status, så de virker i alle browsere). Knapper på en rapport: Løst, Afvis, Slet indhold, Bortvis bruger og Åbn igen. Med valgfri note.

"use client";

import Link from "next/link";
import { useActionState, useRef, startTransition } from "react";
import { Check, X, Trash2, Ban, RotateCcw } from "lucide-react";
import { setReportStatus, deleteReportedContent, type ReportActionState } from "./actions";

export default function ReportActions({
  reportId,
  status,
  canDelete,
  targetLabel,
  targetUserId,
  targetUserBanned,
}: {
  reportId: string;
  status: "open" | "resolved" | "dismissed";
  canDelete: boolean;
  targetLabel: string; // "opslaget", "kommentaren", "gruppen"
  targetUserId: string | null;
  targetUserBanned: boolean;
}) {
  const [statusState, statusAction, statusPending] = useActionState<ReportActionState, FormData>(setReportStatus, {});
  const [deleteState, deleteAction, deletePending] = useActionState<ReportActionState, FormData>(deleteReportedContent, {});
  const pending = statusPending || deletePending;
  const formRef = useRef<HTMLFormElement>(null);

  // Knappens name/value kom ikke altid med i formularen ("Ugyldig status"). Derfor sættes status her.
  function setStatus(status: "resolved" | "dismissed" | "open") {
    if (!formRef.current || pending) return;
    const fd = new FormData(formRef.current);
    fd.set("status", status);
    startTransition(() => statusAction(fd));
  }
  const state = deleteState.ok || deleteState.error ? deleteState : statusState;

  const btn = "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold disabled:opacity-60";

  return (
    <form ref={formRef} className="space-y-2" onSubmit={(e) => e.preventDefault()}>
      <input type="hidden" name="report_id" value={reportId} />

      {status === "open" ? (
        <>
          <input
            name="note"
            maxLength={500}
            placeholder="Note (valgfri, kun for admins)"
            className="w-full rounded-lg border border-mist-100 px-3 py-1.5 text-sm outline-none focus:border-deep-700"
          />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setStatus("resolved")} disabled={pending} className={`${btn} bg-deep-900 text-white hover:bg-deep-800`}>
              <Check className="h-4 w-4" aria-hidden /> Løst
            </button>
            <button type="button" onClick={() => setStatus("dismissed")} disabled={pending} className={`${btn} bg-mist-100 text-deep-900 hover:bg-mist-50 ring-1 ring-mist-100`}>
              <X className="h-4 w-4" aria-hidden /> Afvis
            </button>
            {canDelete && (
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  if (!formRef.current || pending || !confirm(`Slet ${targetLabel}? Det kan ikke fortrydes.`)) return;
                  const fd = new FormData(formRef.current);
                  startTransition(() => deleteAction(fd));
                }}
                className={`${btn} bg-red-600 text-white hover:bg-red-700`}
              >
                <Trash2 className="h-4 w-4" aria-hidden /> Slet {targetLabel}
              </button>
            )}
            {targetUserId && (
              <Link
                href={`/admin/medlemmer/${targetUserId}`}
                className={`${btn} ${targetUserBanned ? "bg-red-100 text-red-800" : "text-red-700 ring-1 ring-red-200 hover:bg-red-50"}`}
              >
                <Ban className="h-4 w-4" aria-hidden /> {targetUserBanned ? "Bortvist" : "Bortvis bruger"}
              </Link>
            )}
          </div>
        </>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setStatus("open")} disabled={pending} className={`${btn} text-deep-800 ring-1 ring-mist-100 hover:bg-mist-50`}>
            <RotateCcw className="h-4 w-4" aria-hidden /> Åbn igen
          </button>
          {targetUserId && (
            <Link href={`/admin/medlemmer/${targetUserId}`} className={`${btn} text-deep-800 ring-1 ring-mist-100 hover:bg-mist-50`}>
              Se bruger
            </Link>
          )}
        </div>
      )}

      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
      {state.ok && <p className="text-sm text-reed-500">{state.ok}</p>}
    </form>
  );
}
