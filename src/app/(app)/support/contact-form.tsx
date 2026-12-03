// src/app/(app)/support/contact-form.tsx
// OPDATERET (logget ind: svaret kommer i Beskeder). Kontaktformularen på /support. Navn og email er udfyldt på forhånd, hvis man er logget ind.
// ?emne=virksomhed vælger emnet på forhånd (bruges fx fra /erhverv).

"use client";

import { useActionState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, MessageCircle, Send } from "lucide-react";
import { sendSupport, type SupportState } from "./actions";
import { SUPPORT_TOPICS } from "./topics";

const inputClass =
  "w-full rounded-lg border border-mist-100 bg-mist-50 px-3 py-2.5 text-deep-950 outline-none focus:border-deep-700 focus:bg-white";
const labelClass = "mb-1 block text-sm font-medium text-deep-900";

export default function ContactForm({
  defaultName,
  defaultEmail,
  defaultTopic,
}: {
  defaultName: string;
  defaultEmail: string;
  defaultTopic: string;
}) {
  const [state, action, pending] = useActionState<SupportState, FormData>(sendSupport, { ok: false });

  if (state.ok) {
    return (
      <div className="rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-mist-100">
        <CheckCircle2 className="mx-auto h-10 w-10 text-reed-500" aria-hidden />
        <p className="mt-3 font-semibold text-deep-950">Tak for din besked</p>
        {state.conversationId ? (
          <>
            <p className="mt-1 text-sm text-deep-700">Du får svar i Beskeder fra FiskoMan Support, så hurtigt vi kan.</p>
            <Link
              href={`/beskeder/${state.conversationId}`}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-deep-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-deep-800"
            >
              <MessageCircle className="h-4 w-4" aria-hidden /> Gå til samtalen
            </Link>
          </>
        ) : (
          <p className="mt-1 text-sm text-deep-700">Vi svarer på mail, så hurtigt vi kan – som regel inden for et par dage.</p>
        )}
      </div>
    );
  }

  const f = state.fields;
  return (
    <form action={action} className="space-y-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-mist-100">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="s-name" className={labelClass}>
            Navn
          </label>
          <input id="s-name" name="name" required maxLength={80} defaultValue={f?.name ?? defaultName} className={inputClass} />
        </div>
        <div>
          <label htmlFor="s-email" className={labelClass}>
            Email
          </label>
          <input
            id="s-email"
            name="email"
            type="email"
            required
            maxLength={200}
            defaultValue={f?.email ?? defaultEmail}
            className={inputClass}
          />
        </div>
      </div>
      <div>
        <label htmlFor="s-topic" className={labelClass}>
          Hvad handler det om?
        </label>
        <select id="s-topic" name="topic" required defaultValue={f?.topic ?? defaultTopic} className={inputClass}>
          <option value="" disabled>
            Vælg emne
          </option>
          {SUPPORT_TOPICS.map((t) => (
            <option key={t.key} value={t.key}>
              {t.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="s-message" className={labelClass}>
          Besked
        </label>
        <textarea
          id="s-message"
          name="message"
          required
          minLength={10}
          maxLength={2000}
          rows={6}
          defaultValue={f?.message ?? ""}
          placeholder="Fortæl os, hvad vi kan hjælpe med. Handler det om en fejl, så skriv gerne hvad du gjorde, og hvad der skete."
          className={inputClass}
        />
      </div>

      {/* Skjult felt mod spam-robotter */}
      <div className="hidden" aria-hidden>
        <input name="website" tabIndex={-1} autoComplete="off" />
      </div>

      {state.error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="flex items-center gap-2 rounded-lg bg-deep-900 px-5 py-2.5 font-semibold text-white hover:bg-deep-800 disabled:opacity-60"
      >
        {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}
        Send besked
      </button>
    </form>
  );
}
