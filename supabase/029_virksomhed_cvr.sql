-- supabase/029_virksomhed_cvr.sql
-- NY FIL. CVR-nummer på virksomhedssider (8 cifre).
-- Obligatorisk for put & take, grejbutik og fiskeguide – valgfrit for foreninger (mange små foreninger har ikke CVR).
-- Kør hele filen én gang i Supabase → SQL Editor (efter 028_virksomheder.sql).

alter table public.businesses add column if not exists cvr text;

alter table public.businesses drop constraint if exists businesses_cvr_format;
alter table public.businesses
  add constraint businesses_cvr_format check (cvr is null or cvr ~ '^[0-9]{8}$');

-- Kræves for alle typer undtagen forening. NOT VALID: gælder kun nye og ændrede rækker.
alter table public.businesses drop constraint if exists businesses_cvr_required;
alter table public.businesses
  add constraint businesses_cvr_required check (type = 'forening' or cvr is not null) not valid;

create index if not exists businesses_cvr_idx on public.businesses (cvr) where cvr is not null;
