// src/app/(app)/support/topics.ts
// NY FIL. Emnerne i kontaktformularen. Nøglerne skal passe med check-reglen i supabase/030_support.sql.

export const SUPPORT_TOPICS = [
  { key: "spoergsmaal", label: "Spørgsmål" },
  { key: "fejl", label: "Noget virker ikke" },
  { key: "konto", label: "Min konto" },
  { key: "virksomhed", label: "Virksomhedssider" },
  { key: "forslag", label: "Forslag til FiskoMan" },
  { key: "andet", label: "Andet" },
] as const;
