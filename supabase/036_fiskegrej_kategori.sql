-- supabase/036_fiskegrej_kategori.sql
-- NY FIL. Fiskeskolen får en 6. kategori: Fiskegrej (pillar-guide og artikler om stænger, hjul, waders osv.).
-- Kør efter 035. Ændrer kun den tilladte liste af kategorier på tabellen articles.

alter table public.articles drop constraint if exists articles_category_check;

alter table public.articles
  add constraint articles_category_check
  check (category in ('havoerredfiskeri','fluefiskeri','put-and-take','geddefiskeri','havfiskeri','fiskegrej'));
