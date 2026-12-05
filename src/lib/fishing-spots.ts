// src/lib/fishing-spots.ts
// NY FIL. Faste kyststrækninger og fjorde til Fiskevejr (/vejr). Punkterne ligger ude i vandet, så DMI's havmodel
// (DKSS) har data for dem. "sea" er de havmodeller, der prøves i rækkefølge, indtil én giver data for punktet.

export type SeaModel = "dkss_idw" | "dkss_nsbs" | "dkss_lf" | "dkss_if" | "dkss_ws" | "dkss_lb";

export type FishingSpot = {
  slug: string;
  name: string;
  region: string;
  lat: number;
  lon: number;
  sea: SeaModel[];
};

export const SPOT_REGIONS = ["Jylland øst", "Fyn og øerne", "Sjælland og Møn", "Lolland, Falster og Bornholm", "Nord- og Vestjylland", "Sønderjylland"] as const;

export const FISHING_SPOTS: FishingSpot[] = [
  // Jylland øst
  { slug: "lillebaelt", name: "Lillebælt ved Middelfart", region: "Jylland øst", lat: 55.47, lon: 9.7, sea: ["dkss_idw", "dkss_lb"] },
  { slug: "kolding-fjord", name: "Kolding Fjord", region: "Jylland øst", lat: 55.49, lon: 9.62, sea: ["dkss_lb", "dkss_idw"] },
  { slug: "vejle-fjord", name: "Vejle Fjord", region: "Jylland øst", lat: 55.69, lon: 9.75, sea: ["dkss_idw", "dkss_lb"] },
  { slug: "horsens-fjord", name: "Horsens Fjord", region: "Jylland øst", lat: 55.85, lon: 10.08, sea: ["dkss_idw"] },
  { slug: "aarhus-bugt", name: "Aarhus Bugt", region: "Jylland øst", lat: 56.1, lon: 10.32, sea: ["dkss_idw"] },
  { slug: "kaloe-vig", name: "Kalø Vig", region: "Jylland øst", lat: 56.24, lon: 10.47, sea: ["dkss_idw"] },
  { slug: "ebeltoft-vig", name: "Ebeltoft Vig", region: "Jylland øst", lat: 56.17, lon: 10.62, sea: ["dkss_idw"] },
  { slug: "djursland-grenaa", name: "Djursland ved Grenaa", region: "Jylland øst", lat: 56.4, lon: 10.98, sea: ["dkss_idw", "dkss_nsbs"] },
  // Fyn og øerne
  { slug: "hindsholm", name: "Hindsholm, Nordfyn", region: "Fyn og øerne", lat: 55.56, lon: 10.6, sea: ["dkss_idw"] },
  { slug: "nordfyn-boegebjerg", name: "Nordfyns kyst", region: "Fyn og øerne", lat: 55.6, lon: 10.1, sea: ["dkss_idw"] },
  { slug: "storebaelt-nyborg", name: "Storebælt ved Nyborg", region: "Fyn og øerne", lat: 55.3, lon: 10.95, sea: ["dkss_idw"] },
  { slug: "sydfyn-faaborg", name: "Sydfyn ved Faaborg", region: "Fyn og øerne", lat: 55.05, lon: 10.2, sea: ["dkss_idw"] },
  { slug: "langeland", name: "Langeland", region: "Fyn og øerne", lat: 54.85, lon: 10.8, sea: ["dkss_idw"] },
  // Sjælland og Møn
  { slug: "sejeroebugten", name: "Sejerøbugten", region: "Sjælland og Møn", lat: 55.8, lon: 11.3, sea: ["dkss_idw"] },
  { slug: "isefjord", name: "Isefjord", region: "Sjælland og Møn", lat: 55.85, lon: 11.8, sea: ["dkss_if", "dkss_idw"] },
  { slug: "oeresund-helsingoer", name: "Øresund ved Helsingør", region: "Sjælland og Møn", lat: 56.03, lon: 12.63, sea: ["dkss_idw"] },
  { slug: "oeresund-amager", name: "Øresund ved Amager", region: "Sjælland og Møn", lat: 55.62, lon: 12.7, sea: ["dkss_idw"] },
  { slug: "stevns", name: "Stevns", region: "Sjælland og Møn", lat: 55.3, lon: 12.5, sea: ["dkss_idw"] },
  { slug: "moen", name: "Møn", region: "Sjælland og Møn", lat: 54.95, lon: 12.6, sea: ["dkss_idw", "dkss_nsbs"] },
  // Lolland, Falster og Bornholm
  { slug: "gedser", name: "Falster ved Gedser", region: "Lolland, Falster og Bornholm", lat: 54.55, lon: 11.95, sea: ["dkss_idw", "dkss_nsbs"] },
  { slug: "bornholm", name: "Bornholm", region: "Lolland, Falster og Bornholm", lat: 55.15, lon: 14.8, sea: ["dkss_nsbs", "dkss_idw"] },
  // Nord- og Vestjylland
  { slug: "limfjorden-loegstoer", name: "Limfjorden ved Løgstør", region: "Nord- og Vestjylland", lat: 56.98, lon: 9.25, sea: ["dkss_lf"] },
  { slug: "limfjorden-mors", name: "Limfjorden ved Mors", region: "Nord- og Vestjylland", lat: 56.8, lon: 8.85, sea: ["dkss_lf"] },
  { slug: "skagen", name: "Skagen", region: "Nord- og Vestjylland", lat: 57.75, lon: 10.65, sea: ["dkss_nsbs", "dkss_idw"] },
  { slug: "hirtshals", name: "Hirtshals", region: "Nord- og Vestjylland", lat: 57.62, lon: 9.95, sea: ["dkss_nsbs"] },
  { slug: "hvide-sande", name: "Vestkysten ved Hvide Sande", region: "Nord- og Vestjylland", lat: 56.0, lon: 8.05, sea: ["dkss_nsbs"] },
  { slug: "esbjerg", name: "Vadehavet ved Esbjerg", region: "Nord- og Vestjylland", lat: 55.45, lon: 8.35, sea: ["dkss_ws", "dkss_nsbs"] },
  // Sønderjylland
  { slug: "als", name: "Als", region: "Sønderjylland", lat: 54.95, lon: 9.95, sea: ["dkss_idw"] },
  { slug: "flensborg-fjord", name: "Flensborg Fjord", region: "Sønderjylland", lat: 54.85, lon: 9.7, sea: ["dkss_idw"] },
];

export function spotBySlug(slug: string) {
  return FISHING_SPOTS.find((s) => s.slug === slug) ?? null;
}

// Afstand i km (haversine)
export function distanceKm(aLat: number, aLon: number, bLat: number, bLon: number) {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLon = toRad(bLon - aLon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function nearestSpot(lat: number, lon: number) {
  let best = FISHING_SPOTS[0];
  let bestKm = Infinity;
  for (const s of FISHING_SPOTS) {
    const km = distanceKm(lat, lon, s.lat, s.lon);
    if (km < bestKm) {
      best = s;
      bestKm = km;
    }
  }
  return { spot: best, km: bestKm };
}
