// src/app/glemt/forms.tsx
// OPDATERET (Cloudflare Turnstile på nulstil adgangskode). De to formularer på /glemt: nulstil adgangskode (mail fra Supabase) og find din login-email (mail via brugernavn).

"use client";

import { useActionState, useRef, useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { sendEmailHint, type HintState } from "./actions";
import Turnstile, { TURNSTILE_SITE_KEY, type TurnstileHandle } from "@/components/turnstile";

const inputClass =
  "w-full rounded-lg border border-mist-100 bg-mist-50 px-3 py-2.5 text-deep-950 outline-none focus:border-deep-700 focus:bg-white";
const btnClass =
  "flex w-full items-center justify-center gap-2 rounded-lg bg-deep-900 py-2.5 text-sm font-semibold text-mist-50 hover:bg-deep-800 disabled:opacity-60";

function Done({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex gap-2 rounded-lg bg-reed-300/30 px-3 py-3 text-sm text-deep-900" role="status">
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-reed-500" aria-hidden />
      <p>{children}</p>
    </div>
  );
}

export function ResetPasswordForm() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const turnstile = useRef<TurnstileHandle>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (TURNSTILE_SITE_KEY && !captchaToken) {
      setError("Vent et øjeblik, mens vi tjekker, at du ikke er en robot. Prøv så igen.");
      return;
    }
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const token = captchaToken ?? undefined;
    turnstile.current?.reset();
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/callback?next=/nyt-adgangskode`,
      captchaToken: token,
    });
    setBusy(false);
    // Vis samme besked uanset om emailen findes – men sig til ved for mange forsøg
    if (error && /rate|seconds|too many/i.test(error.message)) {
      setError("Du har bedt om for mange mails. Vent lidt og prøv igen.");
      return;
    }
    if (error && /captcha/i.test(error.message)) {
      setError("Sikkerhedstjekket mislykkedes. Vent et øjeblik og prøv igen.");
      return;
    }
    setSent(true);
  }

  if (sent)
    return (
      <Done>
        Findes der en profil med <b>{email.trim()}</b>, har vi sendt en mail med et link til at lave en ny adgangskode. Tjek også
        spam-mappen. Linket virker i 1 time.
      </Done>
    );

  return (
    <form onSubmit={submit} className="space-y-3">
      <div>
        <label htmlFor="reset-email" className="mb-1 block text-sm font-medium text-deep-900">
          Din email
        </label>
        <input
          id="reset-email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={inputClass}
        />
      </div>
      <Turnstile ref={turnstile} onToken={setCaptchaToken} />
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <button disabled={busy} className={btnClass}>
        {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
        Send link til ny adgangskode
      </button>
    </form>
  );
}

export function EmailHintForm() {
  const [state, action, pending] = useActionState<HintState, FormData>(sendEmailHint, {});

  if (state.done)
    return (
      <Done>
        Findes brugernavnet, har vi sendt en mail til den email, profilen er oprettet med. Tjek dine indbakker – også spam. Kan du stadig
        ikke finde den, så skriv til os på{" "}
        <a href="mailto:support@fiskoman.dk" className="font-semibold underline">
          support@fiskoman.dk
        </a>
        .
      </Done>
    );

  return (
    <form action={action} className="space-y-3">
      <div>
        <label htmlFor="hint-username" className="mb-1 block text-sm font-medium text-deep-900">
          Dit brugernavn
        </label>
        <div className="flex items-center rounded-lg border border-mist-100 bg-mist-50 px-3 focus-within:border-deep-700 focus-within:bg-white">
          <span className="text-deep-700">@</span>
          <input
            id="hint-username"
            name="username"
            required
            autoCapitalize="none"
            autoCorrect="off"
            placeholder="fx lars_fisker"
            className="w-full bg-transparent py-2.5 pl-1 text-deep-950 outline-none"
          />
        </div>
      </div>
      {state.error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      <button disabled={pending} className={btnClass}>
        {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
        Send mig en mail
      </button>
    </form>
  );
}
