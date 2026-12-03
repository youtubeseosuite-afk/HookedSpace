// src/lib/business-options.ts
// OPDATERET (CVR-nummer). Fælles typer, tekster og hjælpere til virksomhedssider (supabase/028_virksomheder.sql).
// Kan bruges både på serveren og i browseren.

export const BUSINESS_TYPES = [
  { key: "put_take", label: "Put & Take-sø", plural: "Put & Take-søer" },
  { key: "grejbutik", label: "Grejbutik", plural: "Grejbutikker" },
  { key: "forening", label: "Forening", plural: "Foreninger" },
  { key: "guide", label: "Fiskeguide og ture", plural: "Fiskeguider og ture" },
] as const;

export type BusinessType = (typeof BUSINESS_TYPES)[number]["key"];
export type BusinessStatus = "pending" | "approved" | "rejected" | "suspended";

export const BUSINESS_TYPE_KEYS: readonly string[] = BUSINESS_TYPES.map((t) => t.key);

export function businessTypeLabel(type: string) {
  return BUSINESS_TYPES.find((t) => t.key === type)?.label ?? "Virksomhed";
}

export const BUSINESS_STATUS_LABEL: Record<BusinessStatus, string> = {
  pending: "Afventer godkendelse",
  approved: "Godkendt",
  rejected: "Afvist",
  suspended: "Lukket af admin",
};

export type Business = {
  id: string;
  slug: string;
  name: string;
  type: BusinessType;
  cvr: string | null;
  description: string | null;
  logo_path: string | null;
  cover_path: string | null;
  address: string | null;
  postal_code: string | null;
  city: string | null;
  region: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  opening_hours: string | null;
  status: BusinessStatus;
  rejection_reason: string | null;
  followers_count: number;
  created_by: string | null;
  created_at: string;
  approved_at: string | null;
};

export const BUSINESS_COLUMNS =
  "id, slug, name, type, cvr, description, logo_path, cover_path, address, postal_code, city, region, phone, email, website, opening_hours, status, rejection_reason, followers_count, created_by, created_at, approved_at";

export function businessImageUrl(path: string | null | undefined) {
  if (!path) return null;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/business-images/${path}`;
}

// "fiskoman.dk/shop" → "https://fiskoman.dk/shop" (til links), og visning uden https://
export function websiteHref(url: string | null | undefined) {
  if (!url) return null;
  const t = url.trim();
  return /^https?:\/\//i.test(t) ? t : `https://${t}`;
}
export function websiteLabel(url: string | null | undefined) {
  if (!url) return "";
  return url.trim().replace(/^https?:\/\//i, "").replace(/\/$/, "");
}

// Begivenheder der tælles i statistikken (track_business_event)
export type BusinessEvent = "view" | "website" | "phone" | "email" | "map" | "post_view";

// CVR: 8 cifre. Krævet for alle typer undtagen forening.
export function normalizeCvr(v: string | null | undefined) {
  const digits = String(v ?? "").replace(/\D/g, "");
  return digits === "" ? null : digits;
}
export const cvrRequired = (type: string | null | undefined) => !!type && type !== "forening";
