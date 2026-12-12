// src/lib/spot-articles.ts
// NY FIL. Hvilke Fiskeskole-artikler der vises på en fiskevejr-side: først artikler om netop det område,
// så artikler til årstiden og til sidst generelle kystartikler. Kun udgivne artikler vises, så planlagte
// artikler (fx Bornholm og Hvide Sande) kommer med af sig selv, når de udgives.

import type { FishingSpot } from "@/lib/fishing-spots";

const FYN = ["havoerred-fyn"];

const BY_SPOT: Record<string, string[]> = {
  lillebaelt: ["havoerred-lillebaelt-vestfyn", ...FYN],
  assens: ["havoerred-lillebaelt-vestfyn", ...FYN],
  hindsholm: ["havoerred-kerteminde", "havoerred-nordfyn", ...FYN],
  "nordfyn-boegebjerg": ["havoerred-nordfyn", ...FYN],
  "storebaelt-nyborg": ["havoerred-nyborg", ...FYN],
  "sydfyn-faaborg": ["havoerred-sydfyn", "havoerred-aeroe", ...FYN],
  "svendborg-sund": ["havoerred-svendborgsund", "havoerred-sydfyn", ...FYN],
  langeland: ["havoerred-langeland", ...FYN],
  bornholm: ["fiskeri-paa-bornholm"],
  "hvide-sande": ["fiskeri-ved-hvide-sande"],
};

// Måned 1-12 → artikler til årstiden
function seasonal(month: number): string[] {
  if (month === 12 || month <= 2) return ["havoerred-om-vinteren", "farvet-havoerred"];
  if (month <= 5) return ["havoerred-om-foraaret", "hornfiskeri", "sildefiskeri"];
  if (month <= 8) return ["havoerred-om-natten", "molefiskeri", "fladfisk-fra-stranden"];
  return ["havoerred-saeson", "fladfisk-fra-stranden"];
}

const GENERAL = ["havoerred-saeson", "blink-til-havoerred", "mindstemaal-i-saltvand", "havoerredfiskeri"];

export function spotArticleSlugs(spot: FishingSpot, now = new Date()) {
  const month = Number(new Intl.DateTimeFormat("da-DK", { month: "numeric", timeZone: "Europe/Copenhagen" }).format(now));
  return [...new Set([...(BY_SPOT[spot.slug] ?? []), ...seasonal(month), ...GENERAL])];
}
