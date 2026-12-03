// src/app/admin/ugemail/test-button.tsx
// NY FIL. Knap: send testmail til mig.

"use client";

import { useState, useTransition } from "react";
import { Loader2, Send } from "lucide-react";
import { sendTestDigest } from "./actions";

export default function TestButton() {
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={pending}
        onClick={() => start(async () => setMsg((await sendTestDigest()).msg))}
        className="flex items-center gap-2 rounded-lg bg-deep-900 px-4 py-2 text-sm font-semibold text-white hover:bg-deep-800 disabled:opacity-60"
      >
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" aria-hidden />}
        Send testmail til mig
      </button>
      {msg && <span className="text-sm text-deep-800">{msg}</span>}
    </div>
  );
}
