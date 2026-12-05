-- supabase/039_virksomhed_prisliste.sql
-- NY FIL. Prisliste på virksomhedssiden (fx "4 timer – 150 kr.", "Dagskort – 250 kr.").
-- Gemmes som en liste i businesses.price_list: [{ "label": "...", "price": 250, "note": "..." }].
-- Administratorerne retter den i kontrolpanelet (samme regler som resten af siden). Højst 20 linjer.
-- Kør hele filen én gang i Supabase → SQL Editor.

alter table public.businesses add column if not exists price_list jsonb not null default '[]'::jsonb;

alter table public.businesses drop constraint if exists businesses_price_list_check;
alter table public.businesses
  add constraint businesses_price_list_check
  check (jsonb_typeof(price_list) = 'array' and jsonb_array_length(price_list) <= 20);

notify pgrst, 'reload schema';
