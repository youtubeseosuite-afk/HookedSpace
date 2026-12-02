-- supabase/027_besoegende.sql
-- NY FIL. Besøgsstatistik til admin: unikke besøgende pr. dag og hvor mange gæster der opretter en profil.
--   * Hver browser får et anonymt id (gemt i browseren). Det tælles én gang pr. dag (dansk tid).
--   * Vi gemmer kun dag, det anonyme id, om personen var gæst ved første besøg, første side og hvilken side de kom fra.
--     Ingen IP-adresser og ingen cookies til reklame.
--   * Kun admin kan læse tabellen (gennem service role på admin-siden).
-- Kør hele filen én gang i Supabase → SQL Editor.

create table if not exists public.site_visits (
  day          date not null,
  visitor_id   uuid not null,
  user_id      uuid references public.profiles(id) on delete set null,
  first_guest  boolean not null,   -- true hvis personen ikke var logget ind ved dagens første besøg
  first_path   text,
  referrer     text,               -- kun domænet, fx www.facebook.com
  created_at   timestamptz not null default now(),
  primary key (day, visitor_id)
);
create index if not exists site_visits_day_idx on public.site_visits (day);

alter table public.site_visits enable row level security;
-- Ingen regler = ingen kan læse eller skrive direkte. Alt går gennem track_visit() og admin-siden.

create or replace function public.track_visit(p_visitor uuid, p_path text default null, p_referrer text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
begin
  if p_visitor is null then return; end if;

  insert into public.site_visits (day, visitor_id, user_id, first_guest, first_path, referrer)
  values (
    (now() at time zone 'Europe/Copenhagen')::date,
    p_visitor,
    uid,
    uid is null,
    left(p_path, 200),
    left(p_referrer, 200)
  )
  on conflict (day, visitor_id) do update
    set user_id = coalesce(public.site_visits.user_id, excluded.user_id);
exception when others then
  return; -- Statistik må aldrig give fejl på siden
end; $$;
revoke execute on function public.track_visit(uuid, text, text) from public;
grant execute on function public.track_visit(uuid, text, text) to anon, authenticated;
