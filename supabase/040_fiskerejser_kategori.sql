-- supabase/040_fiskerejser_kategori.sql
-- NY FIL. Fiskeskolen får en 7. kategori: Fiskerejser (Norge, Sverige, Rügen, Ebro, Island osv.).
-- Ændrer kun den tilladte liste af kategorier på tabellen articles. Kør hele filen én gang i Supabase → SQL Editor.

alter table public.articles drop constraint if exists articles_category_check;

alter table public.articles
  add constraint articles_category_check
  check (category in ('havoerredfiskeri','fluefiskeri','put-and-take','geddefiskeri','havfiskeri','fiskegrej','fiskerejser'));
