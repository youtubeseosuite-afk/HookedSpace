// src/app/skilt/[id]/print-button.tsx
// NY FIL. Knap der åbner browserens print-dialog (skjules på selve printet).

"use client";

import { Printer } from "lucide-react";

export default function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="flex items-center gap-2 rounded-lg bg-lure-400 px-4 py-2.5 text-sm font-bold text-deep-950 hover:bg-lure-500"
    >
      <Printer className="h-4 w-4" aria-hidden /> Print skiltet
    </button>
  );
}
