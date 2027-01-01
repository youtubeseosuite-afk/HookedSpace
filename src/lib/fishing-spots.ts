// src/lib/fishing-spots.ts
// NY FIL. Faste kyststrækninger og fjorde til Fiskevejr (/vejr). Punkterne ligger ude i vandet, så DMI's havmodel
// (DKSS) har data for dem. "sea" er de havmodeller, der prøves i rækkefølge, indtil én giver data for punktet.

export type SeaModel = "dkss_idw" | "dkss_nsbs" | "dkss_lf" | "dkss_if" | "dkss_ws" | "dkss_lb";

export type FishingSpot = {
  slug: string;
  town: string; // bynavnet folk søger på, fx "vandstand Faaborg"
  name: string;
  region: string;
  lat: number;
  lon: number;
  // Valgfrit punkt til havdata, når byens punkt ligger på land i DMI's havmodel
  seaLat?: number;
  seaLon?: number;
  sea: SeaModel[];
};

export const SPOT_REGIONS = ["Jylland øst", "Fyn og øerne", "Sjælland og Møn", "Lolland, Falster og Bornholm", "Nord- og Vestjylland", "Sønderjylland"] as const;

export const FISHING_SPOTS: FishingSpot[] = [
  // Jylland øst
  { slug: "lillebaelt", town: "Middelfart", name: "Lillebælt ved Middelfart", region: "Jylland øst", lat: 55.47, lon: 9.7, sea: ["dkss_idw", "dkss_lb"] },
  { slug: "kolding-fjord", town: "Kolding", name: "Kolding Fjord", region: "Jylland øst", lat: 55.49, lon: 9.62, sea: ["dkss_lb", "dkss_idw"] },
  { slug: "vejle-fjord", town: "Vejle", name: "Vejle Fjord", region: "Jylland øst", lat: 55.69, lon: 9.75, sea: ["dkss_idw", "dkss_lb"] },
  { slug: "horsens-fjord", town: "Horsens", name: "Horsens Fjord", region: "Jylland øst", lat: 55.85, lon: 10.08, sea: ["dkss_idw"] },
  { slug: "aarhus-bugt", town: "Aarhus", name: "Aarhus Bugt", region: "Jylland øst", lat: 56.1, lon: 10.32, sea: ["dkss_idw"] },
  { slug: "kaloe-vig", town: "Kalø Vig", name: "Kalø Vig", region: "Jylland øst", lat: 56.24, lon: 10.47, sea: ["dkss_idw"] },
  { slug: "ebeltoft-vig", town: "Ebeltoft", name: "Ebeltoft Vig", region: "Jylland øst", lat: 56.17, lon: 10.62, sea: ["dkss_idw"] },
  { slug: "djursland-grenaa", town: "Grenaa", name: "Djursland ved Grenaa", region: "Jylland øst", lat: 56.4, lon: 10.98, sea: ["dkss_idw", "dkss_nsbs"] },
  { slug: "fredericia", town: "Fredericia", name: "Lillebælt ved Fredericia", region: "Jylland øst", lat: 55.56, lon: 9.8, sea: ["dkss_idw", "dkss_lb"] },
  { slug: "juelsminde", town: "Juelsminde", name: "Juelsminde", region: "Jylland øst", lat: 55.71, lon: 10.06, sea: ["dkss_idw"] },
  { slug: "samsoe", town: "Samsø", name: "Samsø", region: "Jylland øst", lat: 55.82, lon: 10.68, sea: ["dkss_idw"] },
  { slug: "mariager-fjord", town: "Hadsund", name: "Mariager Fjord", region: "Jylland øst", lat: 56.69, lon: 10.38, sea: ["dkss_idw"] },
  // Fyn og øerne
  { slug: "hindsholm", town: "Kerteminde", name: "Hindsholm, Nordfyn", region: "Fyn og øerne", lat: 55.56, lon: 10.6, sea: ["dkss_idw"] },
  { slug: "nordfyn-boegebjerg", town: "Bogense", name: "Nordfyns kyst", region: "Fyn og øerne", lat: 55.6, lon: 10.1, sea: ["dkss_idw"] },
  { slug: "storebaelt-nyborg", town: "Nyborg", name: "Storebælt ved Nyborg", region: "Fyn og øerne", lat: 55.3, lon: 10.95, sea: ["dkss_idw"] },
  { slug: "sydfyn-faaborg", town: "Faaborg", name: "Sydfyn ved Faaborg", region: "Fyn og øerne", lat: 55.05, lon: 10.2, sea: ["dkss_idw"] },
  { slug: "langeland", town: "Rudkøbing", name: "Langeland", region: "Fyn og øerne", lat: 54.85, lon: 10.8, sea: ["dkss_idw"] },
  { slug: "assens", town: "Assens", name: "Lillebælt ved Assens", region: "Fyn og øerne", lat: 55.27, lon: 9.84, sea: ["dkss_idw", "dkss_lb"] },
  { slug: "svendborg-sund", town: "Svendborg", name: "Svendborgsund", region: "Fyn og øerne", lat: 55.04, lon: 10.63, seaLat: 55.055, seaLon: 10.62, sea: ["dkss_idw"] },
  { slug: "aeroe", town: "Ærøskøbing", name: "Ærø", region: "Fyn og øerne", lat: 54.9, lon: 10.45, sea: ["dkss_idw"] },
  { slug: "helnaes", town: "Helnæs", name: "Helnæs Bugt", region: "Fyn og øerne", lat: 55.12, lon: 9.95, sea: ["dkss_idw", "dkss_lb"] },
  { slug: "odense-fjord", town: "Odense", name: "Odense Fjord ved udløbet", region: "Fyn og øerne", lat: 55.53, lon: 10.5, sea: ["dkss_idw"] },
  // Sjælland og Møn
  { slug: "sejeroebugten", town: "Sejerøbugten", name: "Sejerøbugten", region: "Sjælland og Møn", lat: 55.8, lon: 11.3, sea: ["dkss_idw"] },
  { slug: "isefjord", town: "Holbæk", name: "Isefjord", region: "Sjælland og Møn", lat: 55.85, lon: 11.8, sea: ["dkss_if", "dkss_idw"] },
  { slug: "oeresund-helsingoer", town: "Helsingør", name: "Øresund ved Helsingør", region: "Sjælland og Møn", lat: 56.03, lon: 12.63, sea: ["dkss_idw"] },
  { slug: "oeresund-amager", town: "Amager", name: "Øresund ved Amager", region: "Sjælland og Møn", lat: 55.62, lon: 12.7, sea: ["dkss_idw"] },
  { slug: "stevns", town: "Stevns", name: "Stevns", region: "Sjælland og Møn", lat: 55.3, lon: 12.5, sea: ["dkss_idw"] },
  { slug: "moen", town: "Møn", name: "Møn", region: "Sjælland og Møn", lat: 54.95, lon: 12.6, sea: ["dkss_idw", "dkss_nsbs"] },
  { slug: "korsoer", town: "Korsør", name: "Storebælt ved Korsør", region: "Sjælland og Møn", lat: 55.33, lon: 11.09, sea: ["dkss_idw"] },
  { slug: "hundested", town: "Hundested", name: "Kattegat ved Hundested", region: "Sjælland og Møn", lat: 55.98, lon: 11.83, sea: ["dkss_idw", "dkss_if"] },
  { slug: "koege-bugt", town: "Køge", name: "Køge Bugt", region: "Sjælland og Møn", lat: 55.45, lon: 12.3, sea: ["dkss_idw"] },
  { slug: "gilleleje", town: "Gilleleje", name: "Kattegat ved Gilleleje", region: "Sjælland og Møn", lat: 56.14, lon: 12.31, sea: ["dkss_idw"] },
  { slug: "kalundborg", town: "Kalundborg", name: "Kalundborg Fjord", region: "Sjælland og Møn", lat: 55.67, lon: 11.05, sea: ["dkss_idw"] },
  { slug: "roskilde-fjord", town: "Frederikssund", name: "Roskilde Fjord ved Frederikssund", region: "Sjælland og Møn", lat: 55.86, lon: 12.05, sea: ["dkss_if", "dkss_idw"] },
  { slug: "vordingborg", town: "Vordingborg", name: "Storstrømmen ved Vordingborg", region: "Sjælland og Møn", lat: 54.99, lon: 11.92, sea: ["dkss_idw"] },
  { slug: "karrebaeksminde", town: "Karrebæksminde", name: "Smålandsfarvandet ved Karrebæksminde", region: "Sjælland og Møn", lat: 55.17, lon: 11.62, sea: ["dkss_idw"] },
  // Lolland, Falster og Bornholm
  { slug: "gedser", town: "Gedser", name: "Falster ved Gedser", region: "Lolland, Falster og Bornholm", lat: 54.55, lon: 11.95, sea: ["dkss_idw", "dkss_nsbs"] },
  { slug: "bornholm", town: "Rønne", name: "Bornholm", region: "Lolland, Falster og Bornholm", lat: 55.1, lon: 14.6, sea: ["dkss_nsbs", "dkss_idw"] },
  { slug: "nakskov", town: "Nakskov", name: "Lolland ved Nakskov", region: "Lolland, Falster og Bornholm", lat: 54.84, lon: 10.98, sea: ["dkss_idw"] },
  { slug: "roedby", town: "Rødby", name: "Femern Bælt ved Rødby", region: "Lolland, Falster og Bornholm", lat: 54.63, lon: 11.35, sea: ["dkss_idw", "dkss_nsbs"] },
  { slug: "bandholm", town: "Bandholm", name: "Smålandsfarvandet ved Bandholm", region: "Lolland, Falster og Bornholm", lat: 54.86, lon: 11.49, sea: ["dkss_idw"] },
  // Nord- og Vestjylland
  { slug: "limfjorden-loegstoer", town: "Løgstør", name: "Limfjorden ved Løgstør", region: "Nord- og Vestjylland", lat: 56.98, lon: 9.25, sea: ["dkss_lf"] },
  { slug: "limfjorden-mors", town: "Nykøbing Mors", name: "Limfjorden ved Mors", region: "Nord- og Vestjylland", lat: 56.8, lon: 8.85, sea: ["dkss_lf"] },
  { slug: "skagen", town: "Skagen", name: "Skagen", region: "Nord- og Vestjylland", lat: 57.75, lon: 10.65, sea: ["dkss_nsbs", "dkss_idw"] },
  { slug: "hirtshals", town: "Hirtshals", name: "Hirtshals", region: "Nord- og Vestjylland", lat: 57.62, lon: 9.95, sea: ["dkss_nsbs"] },
  { slug: "hvide-sande", town: "Hvide Sande", name: "Vestkysten ved Hvide Sande", region: "Nord- og Vestjylland", lat: 56.0, lon: 8.05, sea: ["dkss_nsbs"] },
  { slug: "esbjerg", town: "Esbjerg", name: "Vadehavet ved Esbjerg", region: "Nord- og Vestjylland", lat: 55.45, lon: 8.35, sea: ["dkss_ws", "dkss_nsbs"] },
  { slug: "aalborg-limfjorden", town: "Aalborg", name: "Limfjorden ved Aalborg", region: "Nord- og Vestjylland", lat: 57.07, lon: 10.02, seaLat: 57.055, seaLon: 9.92, sea: ["dkss_lf"] },
  { slug: "frederikshavn", town: "Frederikshavn", name: "Kattegat ved Frederikshavn", region: "Nord- og Vestjylland", lat: 57.44, lon: 10.6, sea: ["dkss_nsbs", "dkss_idw"] },
  { slug: "hals", town: "Hals", name: "Limfjordens udløb ved Hals", region: "Nord- og Vestjylland", lat: 56.99, lon: 10.34, sea: ["dkss_idw", "dkss_lf"] },
  { slug: "saeby", town: "Sæby", name: "Kattegat ved Sæby", region: "Nord- og Vestjylland", lat: 57.33, lon: 10.57, sea: ["dkss_idw", "dkss_nsbs"] },
  { slug: "loekken", town: "Løkken", name: "Vestkysten ved Løkken", region: "Nord- og Vestjylland", lat: 57.38, lon: 9.66, sea: ["dkss_nsbs"] },
  { slug: "thyboroen", town: "Thyborøn", name: "Vestkysten ved Thyborøn", region: "Nord- og Vestjylland", lat: 56.72, lon: 8.12, sea: ["dkss_nsbs", "dkss_lf"] },
  { slug: "struer", town: "Struer", name: "Limfjorden ved Struer", region: "Nord- og Vestjylland", lat: 56.5, lon: 8.62, sea: ["dkss_lf"] },
  { slug: "skive-fjord", town: "Skive", name: "Skive Fjord", region: "Nord- og Vestjylland", lat: 56.62, lon: 9.07, sea: ["dkss_lf"] },
  // Sønderjylland
  { slug: "als", town: "Sønderborg", name: "Als", region: "Sønderjylland", lat: 54.95, lon: 9.95, sea: ["dkss_idw"] },
  { slug: "flensborg-fjord", town: "Flensborg Fjord", name: "Flensborg Fjord", region: "Sønderjylland", lat: 54.85, lon: 9.7, sea: ["dkss_idw"] },
  { slug: "aabenraa", town: "Aabenraa", name: "Aabenraa Fjord", region: "Sønderjylland", lat: 55.04, lon: 9.46, sea: ["dkss_idw"] },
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
