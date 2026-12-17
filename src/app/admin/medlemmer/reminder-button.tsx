// src/app/admin/medlemmer/reminder-button.tsx
// NY FIL. Admin: knap der sender en mail til en bruger, som ikke har gjort sin profil færdig.
// Ubekræftede får et link, der bekræfter emailen. Højst én påmindelse pr. 24 timer.

"use client";

import { useActionState } from "react";
import { Loader2, Mail } from "lucide-react";
import { sendCompletionReminder, type ReminderState } from "./actions";

export default function ReminderButton({ userId, compact = false }: { userId: string; compact?: boolean }) {
  const [state, action, pending] = useActionState<ReminderState, FormData>(sendCompletionReminder, {});
  return (
    <form action={action} className={compact ? "inline-flex flex-col items-start gap-1" : "space-y-2"}>
      <input type="hidden" name="user_id" value={userId} />
      <button
        disabled={pending || !!state.ok}
        className={
          compact
            ? "inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium text-deep-800 ring-1 ring-mist-100 hover:bg-mist-50 disabled:opacity-60"
            : "flex items-center gap-2 rounded-lg bg-deep-900 px-3 py-2 text-sm font-semibold text-mist-50 hover:bg-deep-800 disabled:opacity-60"
        }
      >
        {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Mail className="h-3.5 w-3.5" aria-hidden />}
        {state.ok ? "Sendt" : "Send påmindelse"}
      </button>
      {state.ok && !compact && <p className="text-sm text-reed-500">{state.ok}</p>}
      {state.error && <p className="text-xs text-red-700">{state.error}</p>}
    </form>
  );
}
