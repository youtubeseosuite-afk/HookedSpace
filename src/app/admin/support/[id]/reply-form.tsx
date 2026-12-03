// src/app/admin/support/[id]/reply-form.tsx
// NY FIL. Svarboks på en ticket i admin. Tømmes, når svaret er sendt.

"use client";

import { useActionState, useEffect, useRef } from "react";
import { Loader2, Send } from "lucide-react";
import { replyTicket, type TicketState } from "../actions";

export default function ReplyForm({ ticketId, viaMessages }: { ticketId: string; viaMessages: boolean }) {
  const [state, action, pending] = useActionState<TicketState, FormData>(replyTicket, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);

  return (
    <form ref={ref} action={action} className="space-y-2">
      <input type="hidden" name="ticket_id" value={ticketId} />
      <textarea
        name="body"
        required
        rows={5}
        maxLength={viaMessages ? 2000 : 8000}
        placeholder={viaMessages ? "Skriv et svar – det sendes i Beskeder som FiskoMan Support" : "Skriv et svar – det sendes på mail"}
        className="w-full rounded-lg border border-mist-100 bg-white px-3 py-2.5 text-deep-950 outline-none focus:border-deep-700"
      />
      <div className="flex flex-wrap items-center gap-3">
        <button
          disabled={pending}
          className="flex items-center gap-2 rounded-lg bg-deep-900 px-4 py-2 text-sm font-semibold text-white hover:bg-deep-800 disabled:opacity-60"
        >
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" aria-hidden />}
          {viaMessages ? "Send i Beskeder" : "Send mail"}
        </button>
        {state.ok && <span className="text-sm font-semibold text-reed-500">{state.ok}</span>}
        {state.error && <span className="text-sm text-red-700">{state.error}</span>}
      </div>
    </form>
  );
}
