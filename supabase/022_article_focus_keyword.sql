-- supabase/022_article_focus_keyword.sql
-- NY FIL. Fiskeskolen: fokusord pr. artikel (bruges af SEO-tjekket og AI-hjælpen i editoren). Vises ikke for læserne.
-- Kør hele filen én gang i Supabase → SQL Editor, FØR koden med SEO-tjekket merges.

alter table public.articles
  add column if not exists focus_keyword text check (char_length(focus_keyword) <= 80);
