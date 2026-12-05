// src/app/(app)/virksomhed/[id]/price-list.tsx
// NY FIL. Prisliste i kontrolpanelet: tilføj, ret, flyt og slet linjer (fx "4 timer – 150 kr."). Gemmes i businesses.price_list.

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Loader2, Plus, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { MAX_PRICE_ITEMS, type PriceItem } from "@/lib/business-prices";

type Row = { key: string; label: string; price: string; note: string };

const SUGGESTIONS: Record<string, string[]> = {
  put_take: ["2 timer", "4 timer", "Dagskort", "Aftenkort", "Årskort", "Børn under 12 år"],
  guide: ["Halv dag", "Hel dag", "Ekstra person"],
  forening: ["Kontingent – voksen", "Kontingent – junior", "Gæstekort"],
};

function toRow(p: PriceItem): Row {
  return { key: crypto.randomUUID(), label: p.label, price: p.price === null ? "" : String(p.price).replace(".", ","), note: p.note ?? "" };
}

export default function PriceList({ businessId, type, initial }: { businessId: string; type: string; initial: PriceItem[] }) {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>(initial.map(toRow));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const suggestions = (SUGGESTIONS[type] ?? []).filter((s) => !rows.some((r) => r.label.trim().toLowerCase() === s.toLowerCase()));

  function update(key: string, field: keyof Omit<Row, "key">, value: string) {
    setSaved(false);
    setRows((cur) => cur.map((r) => (r.key === key ? { ...r, [field]: value } : r)));
  }
  function add(label = "") {
    if (rows.length >= MAX_PRICE_ITEMS) return;
    setSaved(false);
    setRows((cur) => [...cur, { key: crypto.randomUUID(), label, price: "", note: "" }]);
  }
  function remove(key: string) {
    setSaved(false);
    setRows((cur) => cur.filter((r) => r.key !== key));
  }
  function move(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= rows.length) return;
    setSaved(false);
    setRows((cur) => {
      const next = [...cur];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  async function save() {
    setError(null);
    const items: PriceItem[] = [];
    for (const r of rows) {
      const label = r.label.trim();
      const priceText = r.price.trim().replace(/\s|kr\.?/gi, "").replace(",", ".");
      if (!label && !priceText && !r.note.trim()) continue; // tom linje springes over
      if (!label) return setError("Hver linje skal have en tekst, fx \"Dagskort\".");
      const price = priceText === "" ? null : Number(priceText);
      if (price !== null && (Number.isNaN(price) || price < 0 || price > 100000)) {
        return setError(`Prisen ved "${label}" skal være et tal, fx 250.`);
      }
      items.push({ label: label.slice(0, 60), price, note: r.note.trim().slice(0, 80) || null });
    }

    setBusy(true);
    const { error: dbErr } = await createClient().from("businesses").update({ price_list: items }).eq("id", businessId);
    setBusy(false);
    if (dbErr) {
      setError("Prislisten kunne ikke gemmes. Prøv igen.");
      return;
    }
    setRows(items.map(toRow));
    setSaved(true);
    router.refresh();
  }

  const input = "w-full rounded-lg border border-mist-100 bg-white px-3 py-2 text-sm text-deep-950 outline-none focus:border-deep-700";

  return (
    <section className="space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-mist-100 sm:p-5">
      <div>
        <h2 className="font-semibold text-deep-900">Priser</h2>
        <p className="text-sm text-deep-700">Vises på jeres side under „Priser“. Lad prisen stå tom, hvis den skal aftales.</p>
      </div>

      {rows.length === 0 && <p className="text-sm text-deep-700">Ingen priser endnu.</p>}

      <ul className="space-y-3">
        {rows.map((r, i) => (
          <li key={r.key} className="space-y-2 rounded-xl bg-mist-50 p-3">
            <div className="flex gap-2">
              <input
                value={r.label}
                onChange={(e) => update(r.key, "label", e.target.value)}
                maxLength={60}
                placeholder="Fx Dagskort"
                aria-label="Tekst"
                className={input}
              />
              <input
                value={r.price}
                onChange={(e) => update(r.key, "price", e.target.value)}
                inputMode="decimal"
                placeholder="kr."
                aria-label="Pris i kr."
                className={`${input} w-24 shrink-0`}
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                value={r.note}
                onChange={(e) => update(r.key, "note", e.target.value)}
                maxLength={80}
                placeholder="Note (valgfri), fx Inkl. 3 fisk"
                aria-label="Note"
                className={input}
              />
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Flyt op" className="rounded-lg p-2 text-deep-700 hover:bg-mist-100 disabled:opacity-30">
                <ArrowUp className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === rows.length - 1} aria-label="Flyt ned" className="rounded-lg p-2 text-deep-700 hover:bg-mist-100 disabled:opacity-30">
                <ArrowDown className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => remove(r.key)} aria-label="Slet linje" className="rounded-lg p-2 text-red-700 hover:bg-red-50">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </li>
        ))}
      </ul>

      {rows.length < MAX_PRICE_ITEMS && (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => add()} className="flex items-center gap-1.5 rounded-lg border border-mist-100 px-3 py-1.5 text-sm font-medium text-deep-900 hover:bg-mist-50">
            <Plus className="h-4 w-4" aria-hidden /> Tilføj linje
          </button>
          {suggestions.map((s) => (
            <button key={s} type="button" onClick={() => add(s)} className="rounded-full bg-mist-100 px-3 py-1.5 text-xs font-medium text-deep-800 hover:bg-mist-50">
              + {s}
            </button>
          ))}
        </div>
      )}

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={busy}
          className="flex items-center gap-2 rounded-lg bg-deep-900 px-4 py-2 text-sm font-bold text-white hover:bg-deep-800 disabled:opacity-60"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />} Gem priser
        </button>
        {saved && <span className="text-sm text-deep-700">Gemt</span>}
      </div>
    </section>
  );
}
