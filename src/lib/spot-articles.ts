// src/lib/spot-articles.ts
// OPDATERET (også omvendt: fiskesteder vist i artikler). Hvilke Fiskeskole-artikler der vises på en fiskevejr-side: først artikler om netop det område,
// så artikler til årstiden og til sidst generelle kystartikler. Kun udgivne artikler vises, så planlagte
// artikler (fx Bornholm og Hvide Sande) kommer med af sig selv, når de udgives.

import { FISHING_SPOTS, SPOT_REGIONS, type FishingSpot } from "@/lib/fishing-spots";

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

// Omvendt vej: fiskevejr-sider der vises i en artikel. Regionale artikler får deres egne områder.
// Artikler om vejr, vind, strøm og sæson får ét fiskested pr. landsdel, valgt ud fra artiklens adresse,
// så linkene spredes over alle fiskesteder i stedet for altid de samme.
const WEATHER_ARTICLES = new Set([
  "paalandsvind-eller-fralandsvind",
  "stroem-og-fiskeri",
  "vandstand-og-havoerred",
  "havoerred-saeson",
  "havoerred-om-vinteren",
  "havoerred-om-foraaret",
  "havoerred-om-natten",
  "havoerredfiskeri",
  "farvet-havoerred",
  "kystfluer-til-havoerred",
  "blink-til-havoerred",
  "gennemloebsblink-til-havoerred",
  "hornfiskeri",
  "molefiskeri",
  "fladfisk-fra-stranden",
  "sildefiskeri",
]);

function hash(text: string) {
  let h = 0;
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

export function articleSpots(slug: string): { spots: FishingSpot[]; local: boolean } {
  const local = FISHING_SPOTS.filter((s) => (BY_SPOT[s.slug] ?? []).includes(slug));
  if (local.length > 0) return { spots: local, local: true };
  if (!WEATHER_ARTICLES.has(slug)) return { spots: [], local: false };
  const h = hash(slug);
  const spots = SPOT_REGIONS.map((region) => {
    const list = FISHING_SPOTS.filter((s) => s.region === region);
    return list[h % list.length];
  }).filter(Boolean) as FishingSpot[];
  return { spots, local: false };
}
