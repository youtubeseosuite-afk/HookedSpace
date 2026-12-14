// src/lib/affiliate-prices.ts
// NY FIL. Levende priser i købsguiderne. Skriv en pris i artiklen som en kode:
//   {{pris:23-daiwa-fuego-lt:2500D|871}}  → "871 kr." (aktuel pris for varianten 2500D)
//   {{pris:shimano-aspire|2899}}          → laveste aktuelle pris for produktet
// "handle" er det sidste stykke af produktets adresse hos Nordic Anglers (nordicanglers.com/products/<handle>).
// Tallet efter | er reserveprisen, som vises i admin-forhåndsvisningen, og hvis prisen ikke er hentet endnu.
// Priserne hentes hver morgen af /api/cron/priser og ligger i tabellen affiliate_prices.

export const PRICE_TOKEN = /\{\{pris:([a-z0-9][a-z0-9-]*)(?::([^|}]+))?(?:\|([\d.,]+))?\}\}/gi;

export type PriceRow = { handle: string; variant: string; price: number; compare_at: number | null; available: boolean };

export function formatKr(n: number) {
  const hasOre = Math.round(n * 100) % 100 !== 0;
  return (
    n.toLocaleString("da-DK", { minimumFractionDigits: hasOre ? 2 : 0, maximumFractionDigits: hasOre ? 2 : 0 }) + " kr."
  );
}

const parseFallback = (s?: string) => (s ? Number(s.replace(/\./g, "").replace(",", ".")) : NaN);

// Alle produkt-handles, der bruges i en tekst
export function priceHandles(markdown: string) {
  return [...new Set([...markdown.matchAll(PRICE_TOKEN)].map((m) => m[1].toLowerCase()))];
}

const norm = (s: string) => s.toLowerCase().replace(/[\s"'’]/g, "");

export function pickPrice(rows: PriceRow[], handle: string, variant?: string): PriceRow | null {
  const own = rows.filter((r) => r.handle === handle.toLowerCase());
  if (!own.length) return null;
  if (!variant) {
    // Laveste pris – helst blandt de varianter, der er på lager, så produktet ikke står som udsolgt, hvis en anden variant kan købes
    const inStock = own.filter((r) => r.available);
    return (inStock.length ? inStock : own).reduce((a, b) => (b.price < a.price ? b : a));
  }
  const v = norm(variant);
  return own.find((r) => norm(r.variant) === v) ?? own.find((r) => norm(r.variant).includes(v)) ?? null;
}

// Sætter priser ind i teksten. Uden rækker (fx i admin-forhåndsvisningen) bruges reserveprisen.
export function fillPrices(markdown: string, rows: PriceRow[] = []) {
  return markdown.replace(PRICE_TOKEN, (_m, handle: string, variant: string | undefined, fb: string | undefined) => {
    const row = pickPrice(rows, handle, variant?.trim());
    const f = parseFallback(fb);
    // Sikring: afviger den hentede pris helt vildt fra reserveprisen (fx pund i stedet for kroner), vises reserveprisen
    const sane = row && (!Number.isFinite(f) || (row.price >= f * 0.4 && row.price <= f * 2.5));
    if (row && sane) return formatKr(row.price) + (row.available ? "" : " (udsolgt lige nu)");
    return Number.isFinite(f) ? formatKr(f) : "se pris i butikken";
  });
}
