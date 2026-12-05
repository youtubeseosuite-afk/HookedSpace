// src/lib/business-prices.ts
// NY FIL. Prisliste på virksomhedssiden (businesses.price_list, SQL 039): type, oprydning og visning af beløb.

export type PriceItem = { label: string; price: number | null; note: string | null };

export const MAX_PRICE_ITEMS = 20;

// Rydder op i det, der kommer fra databasen, så siden aldrig går i stykker på mærkelige data
export function cleanPriceList(raw: unknown): PriceItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((r) => {
      const o = (r ?? {}) as Record<string, unknown>;
      const label = typeof o.label === "string" ? o.label.trim().slice(0, 60) : "";
      const price = typeof o.price === "number" && Number.isFinite(o.price) && o.price >= 0 ? o.price : null;
      const note = typeof o.note === "string" && o.note.trim() ? o.note.trim().slice(0, 80) : null;
      return { label, price, note };
    })
    .filter((p) => p.label)
    .slice(0, MAX_PRICE_ITEMS);
}

// 250 → "250 kr.", 37.5 → "37,50 kr.", 0 → "Gratis", null → ""
export function formatPrice(price: number | null) {
  if (price === null) return "";
  if (price === 0) return "Gratis";
  const whole = Number.isInteger(price);
  return `${price.toLocaleString("da-DK", { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 })} kr.`;
}
