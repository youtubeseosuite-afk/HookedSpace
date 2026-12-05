-- supabase/044_admin_virksomhed.sql
-- NY FIL. Admin kan oprette virksomhedssider selv (/admin/virksomheder/ny). De oprettes af serveren og har ingen
-- created_by. CVR kræves derfor ikke for dem, da admin ofte ikke kender nummeret. Brugeres egne ansøgninger kræver det stadig.
-- Kør hele filen én gang i Supabase → SQL Editor.

alter table public.businesses drop constraint if exists businesses_cvr_required;
alter table public.businesses
  add constraint businesses_cvr_required check (type = 'forening' or cvr is not null or created_by is null) not valid;
